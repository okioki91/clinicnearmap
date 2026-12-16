import { PriceItem, priceItemMetadata, priceItemParams } from '../../../../components/dept/Price';

export const dynamicParams = false;
export const generateStaticParams = () => priceItemParams('korean');
type Props = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: Props) { return priceItemMetadata('korean', (await params).item); }
export default async function Page({ params }: Props) { return <PriceItem k="korean" item={(await params).item} />; }
