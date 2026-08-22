//const fs  require('fs')
import fs from 'fs'
function start(){

    let buildContents = fs.readFileSync('./scripts/buildversion.txt').toString()
    let n = Number(buildContents.trim())
//console.log(n)
    n=n+1
    let buildStr=n+''
//fs.writeFile('buildversion.txt','n+1')
    fs.writeFile('./scripts/buildversion.txt', buildStr, err => {
        if (err) {
            console.error(err);
            return
        } else {
            // file written successfully
        }
    });
    let fileContents = fs.readFileSync('./dist/index.html').toString()

    let newContent=fileContents.replaceAll('xxxx', buildStr)


    fs.writeFile('./dist/index.html', newContent, err => {
        if (err) {
            console.error(err);
            return
        } else {
            console.log('build vision write to index.html : ', buildStr)
        }
    });

    fileContents = fs.readFileSync('./dist/config.js').toString()

    //newContent=fileContents.replaceAll('log: true,', 'log: false,')
    newContent=fileContents.replaceAll("http://localhost:8000", '')
    newContent=newContent.replaceAll('socketUseJson: true,', 'socketUseJson: false,')

    fs.writeFile('./dist/config.js', newContent, err => {
        if (err) {
            console.error(err);
            return
        } else {
            console.log('com')
        }
    });
}

function ChangeConfig(){
    let fileContents = fs.readFileSync('./dist/config.js').toString()

  //let  newContent=fileContents.replaceAll('log: true,', 'log: false,')
  let  newContent=fileContents.replaceAll('socketUseJson: true,', 'socketUseJson: false,')
  //  newContent=newContent.replaceAll("http://localhost:8003", '')
  newContent=newContent.replaceAll("http://localhost:8003", '')
    fs.writeFile('./dist/config.js', newContent, err => {
        if (err) {
            console.error(err);
            return
        } else {
            console.log('Change Config  Complete')
        }
    });
}
ChangeConfig()

