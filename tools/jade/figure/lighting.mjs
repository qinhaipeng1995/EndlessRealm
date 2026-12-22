import * as T from 'three'

export function bladeLight(){
    // A tapered volume around the blade. Its depth is tested against the face and hands.
    const points=[],indices=[],opacity=[]
    for(const [height,width,depth,alpha] of [[12,25,10,0],[42,29,11,1],[207,31,12,1],[279,1,1,.7],[293,0,0,0]]){
        for(let i=0;i<32;i++){
            const a=i*Math.PI/16
            const u=(width+32)*Math.cos(a)
            points.push(((JADE_POSE?185:183)+.9*u+.436*height)/3.47,((JADE_POSE?439:424)-.436*u+.9*height)/3.47,(156+(depth+24)*Math.sin(a))/3.47)
            const k=opacity.length
            opacity.push(alpha)
            const next=i===31?k-31:k+1
            if(k>=32)indices.push(k-32,k,next,next,next-32,k-32)
        }
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('strength',new T.Float32BufferAttribute(opacity,1))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,
        vertexShader:`attribute float strength; varying float glow;
            void main(){
                glow=strength*pow(abs(normalize(normalMatrix*normal).z),3.0);
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader:`varying float glow;
            void main(){gl_FragColor=vec4(.04,.71,1.,.19*glow);}`
    })
    const mesh=new T.Mesh(geometry,material)
    mesh.name='Sword_glow'
    return mesh
}

// The same material response runs in the wardrobe and the full-height turntable.
export function finishModel(root){
    const seen=new Set()
    root.traverse(node=>{
        if(!node.isMesh||seen.has(node.material))return
        const mat=node.material
        seen.add(mat)
        if(mat.name==='HairVertex'){
            mat.roughness=JADE_HEAD?.49:.405
            mat.defines={...mat.defines,USE_UV:''}
            mat.color.setRGB(1.12,1.07,1.04)
        }
        if(mat.name==='Silk'){
            mat.roughness=.47
            mat.color.setRGB(.004,.305,.328)
        }
        if(mat.name==='Sunlit gold'){
            mat.roughness=.32
            mat.metalness=.55
        }
        if(mat.name==='FaceVertex'||mat.name==='Peach')mat.roughness=.58
        const quality={
            HairVertex:[.57,.33,.19],Silk:[.2,.56,.63],Ivory:[.32,.26,.22],
            FaceVertex:[.29,.16,.1],Peach:[.33,.16,.08],Leather:[.15,.09,.04],
            Azure:[.14,.75,1.1],Crystal:[.22,.81,1.1],Frost:[.15,.75,1.2]
        }[mat.name]
        if(!quality)return
        mat.customProgramCacheKey=()=> 'jade-edge-'+mat.name
        mat.onBeforeCompile=shader=>{
            shader.uniforms.jadeRim={value:new T.Vector3(...quality)}
            if(mat.name==='HairVertex'){
                shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
                    #include <color_fragment>
                    float strand=vUv.x*6.2831853;
                    float curl=vUv.y*2.8;
                    float fade=1.-smoothstep(.032,.13,fwidth(vUv.x));
                    float wide=sin(11.*strand+curl);
                    float grain=sin(41.*strand+2.*curl)*sin(17.*strand-curl);
                    diffuseColor.rgb *= 1.+fade*(.105*wide+.27*grain);
                `).replace('#include <roughnessmap_fragment>',`
                    #include <roughnessmap_fragment>
                    roughnessFactor += fade*(.035*wide+.045*grain);
                `)
            }
            if(JADE_HEAD&&mat.name==='HairVertex'){
                // Reconstruct the strand direction from the cross-section UV.
                shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
                    vec3 axis=dFdx(vViewPosition)*dFdy(vUv.x)-dFdy(vViewPosition)*dFdx(vUv.x);
                    axis-=normal*dot(axis,normal);
                    axis*=inversesqrt(max(1e-14,dot(axis,axis)));
                    vec3 halfLight=normalize(vec3(-.48,.64,.42)+geometryViewDir);
                    float strandAngle=dot(axis,halfLight);
                    float ribbon=exp(-32.*strandAngle*strandAngle);
                    float sheen=pow(max(dot(normal,halfLight),.0),4.);
                    outgoingLight+=vec3(.25,.128,.085)*ribbon*sheen*(1.+.22*grain*fade);
                    #include <opaque_fragment>`)
            }
            shader.fragmentShader='uniform vec3 jadeRim;\n'+shader.fragmentShader.replace(
                '#include <opaque_fragment>',`
                float facing = max(dot(normal, geometryViewDir), 0.0);
                float edge = pow(1.0 - min(1.0,facing), 2.7);
                float lightSide = smoothstep(-.18,.88,dot(normal,normalize(vec3(-.80,.74,-.12))));
                outgoingLight += jadeRim * edge * (lightSide + .05);
                #include <opaque_fragment>`)
        }
    })
}
