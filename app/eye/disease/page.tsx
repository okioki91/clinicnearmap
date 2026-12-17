import { DiseaseIndex, diseaseIndexMetadata } from '../../../components/dept/DiseasePage';

export const generateMetadata = () => diseaseIndexMetadata('eye');
export default function Page() { return <DiseaseIndex k="eye" />; }
