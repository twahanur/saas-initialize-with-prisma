import { PrismaClient } from '../../node_modules/@prisma/client/tenant';

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Seeding Settings...\n');

  try {
    // Check if settings already exist
    const existingSettings = await prisma.settings.findFirst();

    if (existingSettings) {
      console.log('ℹ️  Settings already exist. Updating...');
      
      const updatedSettings = await prisma.settings.update({
        where: { id: existingSettings.id },
        data: {
          site_name: process.env.SITE_NAME || 'OptiluxBD CRM',
          contact_email: process.env.CONTACT_EMAIL || 'info@optiluxbd.com',
          contact_phone: process.env.CONTACT_PHONE || '+880 1234-567890',
          address: process.env.COMPANY_ADDRESS || 'Dhaka, Bangladesh',
          facebook_url: process.env.FACEBOOK_URL ? [process.env.FACEBOOK_URL] : ['https://facebook.com/optiluxbd'],
          twitter_url: process.env.TWITTER_URL ? [process.env.TWITTER_URL] : ['https://twitter.com/optiluxbd'],
          instagram_url: process.env.INSTAGRAM_URL ? [process.env.INSTAGRAM_URL] : ['https://instagram.com/optiluxbd'],
          linkedin_url: process.env.LINKEDIN_URL ? [process.env.LINKEDIN_URL] : ['https://linkedin.com/company/optiluxbd'],
          maintenance_mode: process.env.MAINTENANCE_MODE === 'true' ? true : false,
        },
      });

      console.log('✅ Settings updated successfully');
      console.log(`   - Site Name: ${updatedSettings.site_name}`);
      console.log(`   - Contact Email: ${updatedSettings.contact_email}`);
      console.log(`   - Contact Phone: ${updatedSettings.contact_phone}`);
      console.log(`   - Maintenance Mode: ${updatedSettings.maintenance_mode ? 'ON' : 'OFF'}`);
    } else {
      console.log('Creating default settings...');
      
      const newSettings = await prisma.settings.create({
        data: {
          site_name: process.env.SITE_NAME || 'OptiluxBD CRM',
          contact_email: process.env.CONTACT_EMAIL || 'info@optiluxbd.com',
          contact_phone: process.env.CONTACT_PHONE || '+880 1234-567890',
          address: process.env.COMPANY_ADDRESS || 'Dhaka, Bangladesh',
          facebook_url: process.env.FACEBOOK_URL ? [process.env.FACEBOOK_URL] : ['https://facebook.com/optiluxbd'],
          twitter_url: process.env.TWITTER_URL ? [process.env.TWITTER_URL] : ['https://twitter.com/optiluxbd'],
          instagram_url: process.env.INSTAGRAM_URL ? [process.env.INSTAGRAM_URL] : ['https://instagram.com/optiluxbd'],
          linkedin_url: process.env.LINKEDIN_URL ? [process.env.LINKEDIN_URL] : ['https://linkedin.com/company/optiluxbd'],
          maintenance_mode: false,
        },
      });

      console.log('✅ Settings created successfully');
      console.log(`   - Site Name: ${newSettings.site_name}`);
      console.log(`   - Contact Email: ${newSettings.contact_email}`);
      console.log(`   - Contact Phone: ${newSettings.contact_phone}`);
      console.log(`   - Maintenance Mode: ${newSettings.maintenance_mode ? 'ON' : 'OFF'}`);
    }

    console.log('\n✨ Settings seeding completed!\n');
  } catch (error) {
    console.error('❌ Error seeding settings:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
