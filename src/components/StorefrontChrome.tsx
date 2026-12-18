"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import type {ReactNode} from "react";

export default function StorefrontChrome({children,position}:{children:ReactNode;position:"header"|"footer"}){
 const pathname=usePathname();
 const admin=pathname==="/admin"||pathname?.startsWith("/admin/");
 if(!admin)return <>{children}</>;
 if(position==="footer")return null;
 return <header className="dw-admin-masthead"><Link href="/" className="dw2-logo" aria-label="Dealwovo home">deal<span>wovo</span><b>.</b></Link><span>Private workspace</span></header>;
}
