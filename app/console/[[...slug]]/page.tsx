import {ConsoleShell} from "@/components/ConsoleShell";
export default async function ConsoleRoute({params}:{params:Promise<{slug?:string[]}>}){const {slug=[]}=await params;return <ConsoleShell slug={slug}/>}
