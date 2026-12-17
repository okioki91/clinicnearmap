import { DiseaseNational, diseaseMetadata, diseaseParams } from '../../../../components/dept/DiseasePage';

export const dynamicParams = false;
export const generateStaticParams = () => diseaseParams('ortho');
type Props = { params: Promise<{ disease: string }> };
export async function generateMetadata({ params }: Props) { return diseaseMetadata('ortho', (await params).disease); }
export default async function Page({ params }: Props) { return <DiseaseNational k="ortho" slug={(await params).disease} />; }
