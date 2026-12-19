import { useParams } from 'react-router-dom';
import { OnlineBoard } from '../components/board/OnlineBoard';

export function SpectatePage() {
  const { gameId } = useParams<{ gameId: string }>();
  return (
    <section className="space-y-4">
      <OnlineBoard initialGameId={gameId} spectateOnly />
    </section>
  );
}
