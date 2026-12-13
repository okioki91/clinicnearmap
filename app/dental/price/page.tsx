import { PriceHub, priceHubMetadata } from '../../../components/dept/Price';

export const metadata = priceHubMetadata('dental');
export default function Page() { return <PriceHub k="dental" />; }
