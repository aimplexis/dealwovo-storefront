import type {Metadata} from "next";
import type {ReactNode} from "react";
import "./admin.css";

// Admin pages already define their own titles; do not append the brand twice.
export const metadata:Metadata={title:{default:"Dealwovo Administration",template:"%s"},robots:{index:false,follow:false}};
export default function AdminLayout({children}:{children:ReactNode}){return children;}
