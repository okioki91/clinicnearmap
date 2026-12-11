import SgguPage, { sgguMetadata, sgguParams } from '../../../../components/dept/SgguPage';

export const dynamicParams = false;
export const generateStaticParams = () => sgguParams('dental');
type Props = { params: Promise<{ sido: string; sggu: string }> };
export async function generateMetadata({ params }: Props) { return sgguMetadata('dental', await params); }
export default async function Page({ params }: Props) { return <SgguPage k="dental" p={await params} />; }
