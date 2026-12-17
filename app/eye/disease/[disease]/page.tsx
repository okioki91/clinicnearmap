import { DiseaseNational, diseaseMetadata, diseaseParams } from '../../../../components/dept/DiseasePage';

export const dynamicParams = false;
export const generateStaticParams = () => diseaseParams('eye');
type Props = { params: Promise<{ disease: string }> };
export async function generateMetadata({ params }: Props) { return diseaseMetadata('eye', (await params).disease); }
export default async function Page({ params }: Props) { return <DiseaseNational k="eye" slug={(await params).disease} />; }
