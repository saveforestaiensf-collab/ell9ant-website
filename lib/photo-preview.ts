// Only local catalogue and upload paths use the store's image optimizer.
export function photoPreview(src:string,width:96|256|640|1080){
 if(!/^\/(?:api\/images|products|editorial)\//.test(src))return src;
 return '/_next/image?url='+encodeURIComponent(src)+'&w='+width+'&q=75';
}
