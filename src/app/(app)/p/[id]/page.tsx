import { ProjectView } from "@/components/project-view";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The key gives every project a fresh screen, so half-typed text never moves to another project.
  return <ProjectView key={id} id={id} />;
}
