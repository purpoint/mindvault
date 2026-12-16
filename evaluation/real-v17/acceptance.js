const {report}=require('./report')
if(!report().accepted){console.error('Native best candidate fails required receipt safeguards');process.exitCode=1}
