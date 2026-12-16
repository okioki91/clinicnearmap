import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('korean');
export default function Page() { return <StationIndex k="korean" />; }
