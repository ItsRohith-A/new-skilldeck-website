import FooterView from "./elements/FooterView";
import { getFooterData } from "@/lib/footer";
import { getServicesByIds, type ServiceRef } from "@/lib/services";

async function Footer() {
    const data = await getFooterData();

    if (!data) {
        return null;
    }

    // `popular_services` arrives as bare ids that the footer endpoint does not
    // populate, so the names and slugs come from a second lookup. Anything the
    // backend does populate is used as-is.
    const rawServices = data.popular_services || [];
    const inlineServices: ServiceRef[] = rawServices
        .filter((item): item is Exclude<typeof item, string> => typeof item !== "string")
        .filter((item) => Boolean(item?.slug))
        .map((item) => ({ _id: item._id || "", name: item.name || "", slug: item.slug! }));
    const serviceIds = rawServices.filter((item): item is string => typeof item === "string");
    const resolvedServices = await getServicesByIds(serviceIds);

    return <FooterView data={data} services={[...inlineServices, ...resolvedServices]} />;
}

export default Footer;
