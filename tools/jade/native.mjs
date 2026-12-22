import {unpackJade} from './mobile.mjs'
import {installJade,releaseJade} from './fitting.mjs'
let started=false,disabled=false
export function requestJade(host){
    if(started||disabled||!host.getFileSystemManager||!host.loadSubpackage)return
    started=true
    const fail=()=>{disabled=true;releaseJade()}
    try{
        host.onMemoryWarning?.(fail)
        host.loadSubpackage({name:'wardrobe',fail,success(){
            if(disabled)return
            try{
                const img=host.createImage()
                img.onerror=fail
                img.onload=()=>{
                    if(disabled)return
                    try{
                        const disk=host.getFileSystemManager()
                        const data=disk.readFileSync('packs/wardrobe/assets/jade.bin')
                        if(img.width!==2048||img.height!==2048)throw Error()
                        installJade(unpackJade(data,img))
                    }catch{fail()}
                }
                img.src='packs/wardrobe/assets/jade.webp'
            }catch{fail()}
        }})
    }catch{fail()}
}
