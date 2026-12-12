import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Github } from 'lucide-react';
import type { SiteData } from '../lib/types';
import { assetUrl } from '../lib/api';
import { AmbientBackground, Container, Reveal, useButtonRipple } from '../components/ui';
import { ProjectCard } from './Home';

export default function ProjectDetail({ site }: { site: SiteData }) {
  useButtonRipple(site.theme);
  const { slug } = useParams();
  const project = site.projects.find((p) => p.slug === slug);
  if (!project) {
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <div className="max-w-md border p-9 text-center" style={{ borderColor: 'var(--border)', background: 'var(--bg-2)' }}>
          <h1 className="font-heading text-2xl font-bold">Project not found</h1>
          <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>This project may have been unpublished or renamed in the admin CMS.</p>
          <Link to="/#projects" className="btn-primary mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm"><ArrowLeft size={15} /> Back to projects</Link>
        </div>
      </main>
    );
  }
  const related = site.projects.filter((p) => p.slug !== slug).slice(0, 3);
  return (
    <main className="relative min-h-screen overflow-hidden pb-24 pt-28">
      <AmbientBackground theme={site.theme} />
      <Container className="relative z-10">
        <Link to="/#projects" className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--accent-2)' }}>
          <ArrowLeft size={16} /> All projects
        </Link>
        <Reveal theme={site.theme}>
          <p className="eyebrow mt-10">{project.category} · case study</p>
          <h1 className="font-heading mt-4 max-w-3xl font-semibold leading-[1.05]" style={{ fontSize: 'clamp(2.4rem, 6vw, var(--heading-size, 48px))' }}>{project.title}</h1>
          <p className="font-heading mt-6 max-w-3xl text-[1.35rem] italic leading-snug" style={{ color: 'var(--muted)' }}>{project.summary}</p>
          <p className="tag mt-6">{project.tags.join('  ·  ')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {project.githubUrl && (
              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"><Github size={16} /> View on GitHub</a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn-ghost inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"><ExternalLink size={15} /> Live demo</a>
            )}
          </div>
        </Reveal>
        {project.imageUrl && (
          <Reveal theme={site.theme} delay={0.1}>
            <img src={assetUrl(project.imageUrl)} alt={`${project.title} preview`} className="mt-12 w-full border object-cover" style={{ borderColor: 'var(--border)' }} />
          </Reveal>
        )}
        <Reveal theme={site.theme} delay={0.12}>
          <article className="mt-12 max-w-3xl border-t pt-8" style={{ borderColor: 'var(--border)' }}>
            <h2 className="font-heading text-[1.65rem] font-semibold">About this project</h2>
            <p className="mt-4 whitespace-pre-line" style={{ color: 'var(--muted)' }}>{project.description}</p>
          </article>
        </Reveal>
        {related.length > 0 && (
          <>
            <h2 className="font-heading mt-20 text-3xl font-semibold">More projects</h2>
            <div className="mt-6 border-b" style={{ borderColor: 'var(--border)' }}>
              {related.map((p, i) => <ProjectCard key={p.slug} project={p} theme={site.theme} index={i} />)}
            </div>
          </>
        )}
      </Container>
    </main>
  );
}
