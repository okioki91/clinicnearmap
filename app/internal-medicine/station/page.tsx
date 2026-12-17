import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('internal');
export default function Page() { return <StationIndex k="internal" />; }
