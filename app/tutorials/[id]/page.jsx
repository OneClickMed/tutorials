import TutorialDetails from '../../../components/tutorial-details.jsx';

export default function TutorialDetailPage({ params, searchParams }) {
  return <TutorialDetails key={params.id} id={params.id} initialRole={searchParams.role} />;
}
