import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('eye');
export default function Page() { return <StationIndex k="eye" />; }
