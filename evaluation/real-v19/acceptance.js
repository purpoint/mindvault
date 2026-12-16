const {report}=require('./report')
if(!report().accepted){console.error('Neural noisy AND rotated90 recall failed the frozen safeguards');process.exitCode=1}
