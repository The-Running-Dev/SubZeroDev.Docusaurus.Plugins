import React from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

export default function Home() {
  return (
    <Layout title="Home">
      <main className="container margin-vert--lg">
        <h1>Built page</h1>
        <p>
          <Link to="/content">Articles</Link>
        </p>
        <p>
          <Link to="/content/docs/getting-started">Documentation</Link>
        </p>
        <p>
          <Link to="/projects">Projects</Link>
        </p>
        <p>
          <Link to="/content/never-seen-before">A page added after the build</Link>
        </p>
        <p>
          <Link to="/content/built">A built page below the same address</Link>
        </p>
        <p>
          <Link to="/content/missing">A page that does not exist</Link>
        </p>
      </main>
    </Layout>
  );
}
