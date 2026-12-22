import * as T from 'three'

// Orthographic elevation with vertical scale compensated to match the artwork.
export function elevatedView(camera) {
    const p=camera.projectionMatrix.elements
    p[9]=-p[5]*20/113
    p[13]+=p[9]*(camera.position.z-105/2.412)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}

// The texture already contains the key light in the approved pose. Apply only
// the change in lighting as the normal rotates away from its rest orientation.
export function jadeMaterial(mesh) {
    const material = new T.MeshBasicMaterial({
        map: mesh.material.map, side: T.DoubleSide,
    })
    const hair = /Hair|Ponytail|Knot|Curl|Wisp|TieBase|Temple|Bangs|Fringe|Lock/.test(mesh.name)
    const metal = /Blade|Hilt|Buckle|Guard|Grip|Boot/.test(mesh.name)
    const skin = /Face|Ear|Lids|Hand|Neck/.test(mesh.name)
    const gloss = metal ? .11 : hair ? .046 : skin ? .009 : .026
    const exponent = metal ? 52 : hair ? 28 : 14
    material.onBeforeCompile = shader => {
        shader.uniforms.jadeGloss = {value: new T.Vector2(gloss,exponent)}
        const vary = 'varying vec3 jadeWorld; varying vec3 jadeRest;\n'
        shader.vertexShader = vary + shader.vertexShader.replace(
            '#include <defaultnormal_vertex>',
            `#include <defaultnormal_vertex>
             jadeWorld = normalize(transformedNormal);
             jadeRest = normalize(normal);`)
        shader.fragmentShader = vary + 'uniform vec2 jadeGloss;\n' + shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `vec3 key = normalize(vec3(-.58,.71,.42));
             vec3 halfway = normalize(key + vec3(0.,0.,1.));
             vec3 n = normalize(jadeWorld);
             vec3 ref = normalize(jadeRest);
             float diffuseDelta = max(dot(n,key),0.)-max(dot(ref,key),0.);
             float shine = pow(max(dot(n,halfway),0.),jadeGloss.y);
             float restShine = pow(max(dot(ref,halfway),0.),jadeGloss.y);
             float rim = pow(1.-abs(n.z),3.)-pow(1.-abs(ref.z),3.);
             outgoingLight *= 1. + .26*diffuseDelta;
             outgoingLight += vec3(1.,.845,.63)*(jadeGloss.x*(shine-restShine)+.011*rim);
             outgoingLight = max(outgoingLight,vec3(0.));
             #include <opaque_fragment>`)
    }
    return material
}
