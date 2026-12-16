import Foundation
import Vision
import CoreML
import ImageIO
struct Box: Codable { let x0: Double; let y0: Double; let x1: Double; let y1: Double }
struct Word: Codable { let text: String; let confidence: Double; let bbox: Box; let lineId: Int }
struct Output: Codable { let text: String; let regions: [Word]; let width: Int; let height: Int; let revision: Int }
do {
 guard (CommandLine.arguments.count == 2 || (CommandLine.arguments.count == 3 && CommandLine.arguments[2] == "--language-correction")) else { throw NSError(domain:"ocr",code:1,userInfo:[NSLocalizedDescriptionKey:"Expected one image path"]) }
 let url=URL(fileURLWithPath:CommandLine.arguments[1])
 guard let source=CGImageSourceCreateWithURL(url as CFURL,nil),let image=CGImageSourceCreateImageAtIndex(source,0,nil) else { throw NSError(domain:"ocr",code:2,userInfo:[NSLocalizedDescriptionKey:"Unreadable image"]) }
 let request=VNRecognizeTextRequest()
 request.revision = 3
 request.recognitionLevel = .accurate
 if #available(macOS 14.0, *) {
  for (stage,devices) in try request.supportedComputeStageDevices {
   if let cpu=devices.first(where: { if case .cpu = $0 { return true }; return false }) { request.setComputeDevice(cpu,for:stage) }
  }
 } else { request.usesCPUOnly = true }
 request.usesLanguageCorrection = CommandLine.arguments.count == 3
 request.recognitionLanguages = ["en-US"]
 request.minimumTextHeight = 0.005
 try VNImageRequestHandler(cgImage:image,options:[:]).perform([request])
 let width=image.width,height=image.height,regex=try NSRegularExpression(pattern:"\\S+")
 let observations=(request.results ?? []).sorted { a,b in abs(a.boundingBox.midY-b.boundingBox.midY)>0.005 ? a.boundingBox.midY>b.boundingBox.midY : a.boundingBox.minX<b.boundingBox.minX }
 var words:[Word]=[],texts:[String]=[]
 for (lineId,observation) in observations.enumerated() {
  guard let candidate=observation.topCandidates(1).first else { continue }
  texts.append(candidate.string)
  for match in regex.matches(in:candidate.string,range:NSRange(candidate.string.startIndex...,in:candidate.string)) {
   guard let range=Range(match.range,in:candidate.string),let rectangle=try candidate.boundingBox(for:range) else { continue }
   let b=rectangle.boundingBox
   words.append(Word(text:String(candidate.string[range]),confidence:Double(candidate.confidence)*100,bbox:Box(x0:Double(b.minX)*Double(width),y0:(1-Double(b.maxY))*Double(height),x1:Double(b.maxX)*Double(width),y1:(1-Double(b.minY))*Double(height)),lineId:lineId))
  }
 }
 let output=Output(text:texts.joined(separator:"\n"),regions:words,width:width,height:height,revision:request.revision)
 print(String(data:try JSONEncoder().encode(output),encoding:.utf8)!)
} catch { fputs("OCR failed: \(error.localizedDescription)\n",stderr);exit(1) }
