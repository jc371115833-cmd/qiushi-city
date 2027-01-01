// Only a loopback Vite session can supply these data-only overrides.
// Keep the profile IDs, module definitions and executable entries stable.
type Outfit={
  label:string,labelEn:string,image:string,
  details:{
    name:string,en:string,description:string,descriptionEn:string,
    author:string,license:string,version:string
  }
}
export const localCast:Partial<Record<string,Outfit>>=
  import.meta.env?.QIUSHI_LOCAL_CAST??{}
