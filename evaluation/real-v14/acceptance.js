const {report}=require('./report')
if(!report().accepted){console.error('Frozen native candidate fails required receipt safeguards');process.exitCode=1}
