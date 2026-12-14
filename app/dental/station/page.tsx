import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('dental');
export default function Page() { return <StationIndex k="dental" />; }
