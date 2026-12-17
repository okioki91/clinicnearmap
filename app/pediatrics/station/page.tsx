import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('peds');
export default function Page() { return <StationIndex k="peds" />; }
