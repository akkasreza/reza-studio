import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
 return {name:"REZA WRITTING STUDIO",short_name:"Reza Studio",description:"Writing and HTML editing studio",start_url:"/",display:"standalone",background_color:"#f4f6fa",theme_color:"#123b78",icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}]};
}
