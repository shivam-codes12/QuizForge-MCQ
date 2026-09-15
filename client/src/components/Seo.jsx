import { Helmet } from 'react-helmet-async';

export default function Seo({ title, description }) {
  const fullTitle = title ? `${title} · QuizForge` : 'QuizForge — MCQ Platform';
  const desc =
    description ||
    'Modern MCQ practice platform. Choose a topic, answer questions, and review results.';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
    </Helmet>
  );
}
