const {verify}=require('./run');verify()
if(!require('./results.json').accepted){console.error('Fresh held-out receipt recall did not improve');process.exitCode=1}
