import { StationIndex, stationIndexMetadata } from '../../../components/dept/StationPage';

export const generateMetadata = () => stationIndexMetadata('plastic');
export default function Page() { return <StationIndex k="plastic" />; }
