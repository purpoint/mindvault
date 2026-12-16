const {report}=require('./report')
if(!report().accepted){console.error('Noisy AND rotated90 receipt recall did not improve under all frozen safeguards');process.exitCode=1}
