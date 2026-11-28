import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { servicesData } from '../data/services';
import { getAllPages, getPageUrl } from '../utils/pageStorage';
import DynamicPage from './DynamicPage';
import ServiceOverview from '../components/services/ServiceOverview';
import SubServicesGrid from '../components/services/SubServicesGrid';
import TechStack from '../components/services/TechStack';
import ServiceTeam from '../components/services/ServiceTeam';
import WhyChooseUs from '../components/services/WhyChooseUs';
import HomeContact from '../components/home/HomeContact';
import { ArrowLeft } from 'lucide-react';
import Reveal from '../components/common/Reveal';
import SEO from '../components/SEO';

const ServiceDetail = () => {
  const { serviceId } = useParams();
  const service = servicesData.find(s => s.id === serviceId);
  const [cmsSubPages, setCmsSubPages] = useState([]);

  useEffect(() => {
    let active = true;
    const loadSubPages = async () => {
      if (!serviceId) return;
      try {
        const all = await getAllPages();
        if (!active) return;
        const matching = all.filter(
          (p) =>
            p &&
            p.status === 'published' &&
            (p.urlPrefix === `services/${serviceId}/` || p.parentServiceId === serviceId)
        );
        setCmsSubPages(
          matching.map((p) => ({
            id: p.slug,
            title: p.title,
            description: p.seoDescription || `Explore ${p.title}.`,
            image: p.ogImage || undefined,
            customUrl: getPageUrl(p),
          }))
        );
      } catch (_) {}
    };
    loadSubPages();
    return () => { active = false; };
  }, [serviceId]);

  // If not a static service, seamlessly check for a CMS Dynamic Page
  if (!service) {
    return <DynamicPage customSlug={serviceId} />;
  }

  const combinedSubServices = [...(service.subServices || []), ...cmsSubPages];

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": service.title,
    "description": service.shortDescription,
    "url": `https://offshoreminds.com/services/${service.id}`,
    "provider": {
      "@type": "Organization",
      "name": "Offshore Minds",
      "url": "https://offshoreminds.com"
    },
    "serviceType": service.title,
    "areaServed": "Worldwide"
  };

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title={service.title}
        description={service.shortDescription}
        path={`/services/${service.id}`}
        keywords={`${service.title}, offshore minds, real estate outsourcing, CRE services`}
        schema={serviceSchema}
      />

      {/* Bloom Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-full blur-[120px] animate-pulse float-soft"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-bloom-blue/10 rounded-full blur-[100px] pointer-events-none"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10 flex flex-col items-center text-center">


          <div className="max-w-4xl">
            <Reveal width="100%">
              <span className="text-bloom-blue font-semibold tracking-wider uppercase text-sm mb-2 block">Our Expertise</span>
            </Reveal>
            <Reveal delay={100} width="100%">
              <h1 className="text-5xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-blue mb-6 leading-tight">
                {service.title}
              </h1>
            </Reveal>
            <Reveal delay={200} width="100%">
              <p className="text-xl text-bloom-text-muted font-light leading-relaxed max-w-2xl mx-auto">
                {service.shortDescription}
              </p>
            </Reveal>
          </div>
        </div>

        {/* Fade Bottom */}
        <div className="absolute bottom-0 w-full h-32 bg-gradient-to-t from-bloom-dark to-transparent z-10"></div>
      </section>

      <ServiceOverview overview={service.overview} description={service.fullDescription} title={service.title} />

      <SubServicesGrid subServices={combinedSubServices} serviceId={service.id} />

      <TechStack toolLogos={service.toolLogos} />

      <ServiceTeam
        initialServiceId={service.id}
      />

      <WhyChooseUs />

      <HomeContact />
    </div>
  );
};

export default ServiceDetail;
