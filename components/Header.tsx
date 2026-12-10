import Link from "next/link";

export function Header(){return <header className="topbar">
  <Link className="brand" href="/"><span className="brandmark">BO</span><span>BedrockOps</span></Link>
  <nav className="navlinks" aria-label="Primary"><Link href="/about">About</Link><Link href="/docs">Docs</Link><Link href="https://github.com/gargparth2003/bedrockops">GitHub</Link><Link className="btn btn-primary" href="/console">Launch console</Link></nav>
</header>}

export function Footer(){return <footer className="footer"><div className="footer-inner"><div><div className="brand"><span className="brandmark">BO</span>BedrockOps</div><p>Right Model. Right Architecture. Right Cost.</p></div><div><strong>Designed and developed by Parth Garg.</strong><p className="tiny">Master&apos;s student specializing in Cloud Computing.</p><p className="tiny">BedrockOps is an independent engineering project inspired by AWS cloud management workflows.<br/>It is not affiliated with or endorsed by Amazon Web Services.</p></div></div></footer>}
