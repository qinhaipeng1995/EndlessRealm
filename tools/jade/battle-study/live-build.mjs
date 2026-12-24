import {build} from 'esbuild';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';

export async function liveBuild(){
    const stage=readFileSync('tools/jade/sword/stage.mjs','utf8');
    const lighting=stage.slice(stage.indexOf('const scene='),stage.indexOf('const clay='))
        .replace("$('status').textContent='需要 WebGL 2。可打开目录里的连续动作图。'","");
    const parse=stage.slice(stage.indexOf('const waiting='),stage.indexOf('function dispose('))
        .replace('script.src=key+', "script.src='../build/dev16/JV01-D4/'+key+")
        .replace('const finished=new Set()', `
            const parts={};
            asset.scene.traverse(o=>{
                const node=asset.parser.json.nodes[asset.parser.associations.get(o)?.nodes];
                if(node?.mesh!==undefined)parts[node.name]=o;
            });
            const finished=new Set()`)
        .replace('return {key,tier,obj:', 'return {parts,key,tier,obj:');
    const app=await build({stdin:{contents:`
        import * as T from 'three';
        import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
        import {surface} from '../sword/surface.mjs';
        import {assemble} from './live.mjs';
        window.initJade=async()=>{
            const canvas=document.createElement('canvas');
            ${lighting}
            ${parse}
            return assemble(parse,scene,renderer,camera);
        };`, resolveDir:resolve('tools/jade/battle-study')},
        define:{ADVANCED:'false',FINISH:'true'},bundle:true,write:false,minify:true});
    return app.outputFiles[0].text;
}
