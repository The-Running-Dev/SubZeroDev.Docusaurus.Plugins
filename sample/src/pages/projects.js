import React from 'react';
import Layout from '@theme/Layout';
// An installed site imports '@absolutezerodev/docusaurus-plugin-runtime-content/client'.
import { useRuntimeData } from '../../../dist/hooks.js';

export default function Projects() {
  const projects = useRuntimeData('projects');
  return (
    <Layout title="Projects">
      <main className="container margin-vert--lg">
        <h1>Projects</h1>
        {projects.status === 'loading' && <p>Loading…</p>}
        {projects.status === 'error' && <p role="alert">{projects.error.message}</p>}
        {projects.status === 'ready' && (
          <ul>
            {projects.value.map((project) => (
              <li key={project.name}>{project.name}</li>
            ))}
          </ul>
        )}
      </main>
    </Layout>
  );
}
