import { DiseaseIndex, diseaseIndexMetadata } from '../../../components/dept/DiseasePage';

export const generateMetadata = () => diseaseIndexMetadata('ortho');
export default function Page() { return <DiseaseIndex k="ortho" />; }
