// Manually traced at 941 × 1672. Independent of the loft coordinates.
const outline=`M 229 314 Q230 269 285 267 L305 258 Q282 249 287 219 Q295 246 325 226 Q367 165 441 173 Q482 180 484 239 Q532 236 548 286 Q566 288 571 322 Q578 348 586 338 L577 355 L581 366 L563 370 Q561 391 546 402 L539 399 Q528 424 507 429 Q530 430 523 453 L522 459 L541 475 L569 471 L582 483 L589 465 L580 463 Q562 445 571 433 L585 425 L599 433 L656 306 L697 273 L696 324 L633 443 L648 465 L646 477 L626 483 L608 477 Q620 502 600 519 L589 519 L582 536 L587 544 L580 551 L561 543 L569 531 L579 519 L569 517 L548 515 L538 525 L597 612 Q591 643 566 664 L555 629 L550 649 L551 670 L545 678 L547 691 Q584 698 584 722 L571 731 L503 727 L499 696 L493 671 L486 671 L489 652 L460 650 L449 671 L443 680 L434 711 L425 726 L425 750 L375 752 Q368 727 383 710 L394 680 L385 672 L391 654 Q356 648 347 624 L375 595 L427 558 L416 554 L414 572 L398 582 L378 578 L364 567 L373 544 L385 509 L403 484 L413 466 L370 491 L331 518 L282 532 L264 550 L229 536 L221 522 Q221 489 298 471 L345 467 L284 439 Q257 440 235 473 Q198 433 233 409 Q277 374 319 401 L374 440 L402 445 L437 424 L416 423 L422 410 Q386 408 388 382 L370 395 L377 374 L352 365 L374 354 L362 339 Q332 369 304 354 L285 343 L324 340 L285 327 Q242 305 253 349 Q230 346 229 314 Z M 420 538 L438 513 L445 515 L443 537 L424 549 Z`
import fs from 'node:fs'
export async function measure(page){
    const result=await page.evaluate(async ([outline,src])=>{
        const target=new Image()
        target.src=src
        await target.decode()
        const off=document.createElement('canvas')
        off.width=941;off.height=1672
        const ctx=off.getContext('2d',{willReadFrequently:true})
        const read=()=>ctx.getImageData(0,0,941,1672).data
        ctx.drawImage(target,0,0)
        const expected=read()
        ctx.clearRect(0,0,941,1672)
        ctx.fill(new Path2D(outline),'evenodd')
        const mask=read()
        ctx.clearRect(0,0,941,1672)
        const span=288*2.412
        await new Promise(resolve=>requestAnimationFrame(()=>{
            ctx.drawImage(document.querySelector('canvas'),470-144*2.412,753-268*2.412,span,span)
            resolve()
        }))
        const actual=read()
        let union=0,overlap=0,sum=0,extra=0,missing=0
        for(let i=0;i<mask.length;i+=4){
            let a=mask[i+3]>=128,b=actual[i+3]>=128
            if(a||b) union++
            if(a&&!b)missing++
            if(b&&!a)extra++
            if(a&&b){
                overlap++
                for(let j=0;j<3;j++)sum+=Math.abs(expected[i+j]-actual[i+j])
            }
        }
        return {union,overlap,extra,missing,iou:overlap/union,meanRgbError:sum/(3*overlap)}
    },[outline,'data:image/png;base64,'+fs.readFileSync('docs/art/wardrobe_jade_concept.png','base64')])
    if(!result.overlap)throw Error('未读到实时画布')
    return result
}
