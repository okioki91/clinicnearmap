import { PriceItem, priceItemMetadata, priceItemParams } from '../../../../components/dept/Price';

export const dynamicParams = false;
export const generateStaticParams = () => priceItemParams('eye');
type Props = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: Props) { return priceItemMetadata('eye', (await params).item); }
export default async function Page({ params }: Props) { return <PriceItem k="eye" item={(await params).item} />; }
