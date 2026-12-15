const {report}=require('./report')
if(!report().accepted){console.error('Fresh held-out OCR receipt recall did not improve');process.exitCode=1}
