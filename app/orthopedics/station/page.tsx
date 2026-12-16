import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('ortho');
export default function Page() { return <StationIndex k="ortho" />; }
