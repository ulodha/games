import { RapidCharadesApp } from './games/rapid-charades/RapidCharadesApp';
import { useAppRouter } from './lib/router';
import { LandingPage } from './pages/LandingPage';

export function App() {
  const { route, navigate } = useAppRouter();

  if (route === '/rapid-charades') {
    return <RapidCharadesApp onBackToHub={() => navigate('/')} />;
  }

  return <LandingPage onNavigate={navigate} />;
}
