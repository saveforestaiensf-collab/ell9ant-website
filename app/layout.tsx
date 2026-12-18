import type {Metadata} from 'next';import {Provider} from '@/components/provider';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/noto-sans-arabic/wght.css';
import '@fontsource/lalezar/arabic-400.css';
import './globals.css';
import './lookbook.css';
import './studio.css';
export const metadata:Metadata={title:{default:'ELL9ANT — Pieces with a story',template:'%s | ELL9ANT'},description:'Vintage finds, outdoor essentials and individual style. Shop ELL9ANT.',robots:{index:false,follow:false}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Provider>{children}</Provider></body></html>;}
