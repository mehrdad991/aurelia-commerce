using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Store.Domain.Entities;
using Store.Domain.Enums;

namespace Store.Infrastructure.Persistence;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(
        StoreDbContext db,
        UserManager<ApplicationUser> userManager,
        RoleManager<ApplicationRole> roleManager,
        ILogger logger,
        bool migrateDatabase = true)
    {
        if (migrateDatabase && db.Database.IsRelational())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            await db.Database.EnsureCreatedAsync();
        }

        // 1. Seed Roles
        foreach (var roleName in RoleNames.All)
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new ApplicationRole
                {
                    Name = roleName,
                    Description = $"{roleName} system role"
                });
            }
        }

        // 2. Seed Users
        var admin = await EnsureUserAsync(
            userManager,
            "admin@aurelia.store",
            "Admin@12345!",
            "Julian",
            "Vance",
            "+1 (212) 555-0190",
            [RoleNames.SuperAdmin, RoleNames.Admin]);

        await EnsureUserAsync(
            userManager,
            "manager@aurelia.store",
            "Manager@12345!",
            "Darius",
            "rostami",
            "+1 (212) 555-0194",
            [RoleNames.Manager]);

        var elena = await EnsureUserAsync(
            userManager,
            "elena@aurelia.store",
            "Customer@12345!",
            "Elena",
            "Laurent",
            "+1 (415) 555-0142",
            [RoleNames.Customer]);

        var aria = await EnsureUserAsync(
            userManager,
            "aria@aurelia.store",
            "Customer@12345!",
            "Aria",
            "Kiani",
            "+1 (310) 555-0178",
            [RoleNames.Customer]);

        if (!await db.Addresses.AnyAsync(a => a.UserId == elena.Id))
        {
            db.Addresses.AddRange(
                new Address
                {
                    UserId = elena.Id,
                    Label = "Manhattan Residence",
                    FullName = "Elena Laurent",
                    PhoneNumber = "+1 (415) 555-0142",
                    Line1 = "432 Park Avenue, Suite 48B",
                    City = "New York",
                    State = "NY",
                    PostalCode = "10022",
                    Country = "United States",
                    IsDefaultShipping = true,
                    IsDefaultBilling = true
                },
                new Address
                {
                    UserId = elena.Id,
                    Label = "Design Studio",
                    FullName = "Elena Laurent",
                    PhoneNumber = "+1 (415) 555-0142",
                    Line1 = "118 Mercer Street, Floor 4",
                    City = "New York",
                    State = "NY",
                    PostalCode = "10012",
                    Country = "United States"
                });
            await db.SaveChangesAsync();
        }

        // 3. Seed Site Settings
        if (!await db.SiteSettings.AnyAsync())
        {
            db.SiteSettings.AddRange(
                new SiteSetting { Key = "StoreName", Value = "AURELIA", Group = "General", Description = "Brand display name" },
                new SiteSetting { Key = "StoreTagline", Value = "Objects of Precision & Quiet Luxury", Group = "General", Description = "Primary brand tagline" },
                new SiteSetting { Key = "StoreTaglineFa", Value = "اشیای مهندسی‌شده با شکوه مینیمال", Group = "General", Description = "Persian brand tagline" },
                new SiteSetting { Key = "CurrencyCode", Value = "USD", Group = "Currency", Description = "ISO 4217 currency code" },
                new SiteSetting { Key = "CurrencySymbol", Value = "$", Group = "Currency", Description = "Display currency symbol" },
                new SiteSetting { Key = "TaxRatePercent", Value = "8.5", Group = "Tax", Description = "Sales tax percentage" },
                new SiteSetting { Key = "FreeShippingThreshold", Value = "250", Group = "Shipping", Description = "Order amount for complimentary shipping" },
                new SiteSetting { Key = "DefaultShippingFee", Value = "18", Group = "Shipping", Description = "Default shipping estimate" },
                new SiteSetting { Key = "SupportEmail", Value = "concierge@aurelia.store", Group = "Contact", Description = "Customer concierge email" },
                new SiteSetting { Key = "SupportPhone", Value = "+1 (800) 555-0199", Group = "Contact", Description = "Concierge phone number" },
                new SiteSetting { Key = "SeoDefaultTitle", Value = "AURELIA — Flagship Technology & Architectural Design", Group = "Seo", Description = "Default meta title" },
                new SiteSetting { Key = "SeoDefaultDescription", Value = "Discover precision-crafted audio, horology, imaging, and minimalist workspace instruments.", Group = "Seo", Description = "Default meta description" }
            );
            await db.SaveChangesAsync();
        }

        // 4. Seed Shipping Methods
        if (!await db.ShippingMethods.AnyAsync())
        {
            db.ShippingMethods.AddRange(
                new ShippingMethod
                {
                    Name = "Insured Standard Courier",
                    NameFa = "ارسال استاندارد بیمه شده",
                    Description = "Signature-required insured ground delivery.",
                    DescriptionFa = "تحویل مطمئن با بیمه کامل مرسوله",
                    Code = "standard-insured",
                    BaseCost = 18m,
                    FreeShippingThreshold = 250m,
                    EstimatedDaysMin = 3,
                    EstimatedDaysMax = 5,
                    IsActive = true,
                    DisplayOrder = 1
                },
                new ShippingMethod
                {
                    Name = "Priority Express Air",
                    NameFa = "ارسال سریع هوایی پیشتاز",
                    Description = "Expedited 1–2 business day air courier.",
                    DescriptionFa = "تحویل فوری ۱ تا ۲ روز کاری",
                    Code = "express-air",
                    BaseCost = 35m,
                    FreeShippingThreshold = 900m,
                    EstimatedDaysMin = 1,
                    EstimatedDaysMax = 2,
                    IsActive = true,
                    DisplayOrder = 2
                },
                new ShippingMethod
                {
                    Name = "White-Glove Private Concierge",
                    NameFa = "تحویل اختصاصی VIP",
                    Description = "Scheduled hand-delivery with bespoke gift presentation.",
                    DescriptionFa = "تحویل هماهنگ‌شده اختصاصی با بسته‌بندی ویژه",
                    Code = "white-glove",
                    BaseCost = 65m,
                    FreeShippingThreshold = null,
                    EstimatedDaysMin = 1,
                    EstimatedDaysMax = 1,
                    IsActive = true,
                    DisplayOrder = 3
                });
            await db.SaveChangesAsync();
        }

        // 5. Seed Brands & Categories & Products
        if (!await db.Products.AnyAsync())
        {
            var bAurelia = new Brand
            {
                Name = "Aurelia Atelier",
                Slug = "aurelia-atelier",
                LogoUrl = "/images/catalog/hero-desk.jpg",
                Description = "In-house industrial design collective crafting heirloom-grade personal electronics and architectural objects.",
                DescriptionFa = "استودیوی طراحی صنعتی اورلیا، خالق ابزارهای الکترونیکی و اشیای معماری ماندگار.",
                WebsiteUrl = "https://aurelia.store",
                IsActive = true,
                IsFeatured = true
            };
            var bKlang = new Brand
            {
                Name = "Klangwerk",
                Slug = "klangwerk",
                LogoUrl = "/images/catalog/speaker.jpg",
                Description = "Acoustic engineering house dedicated to reference-grade wireless transducers and spatial audio.",
                DescriptionFa = "مهندسی آکوستیک پیشرو در ساخت هدفون و اسپیکرهای بی‌سیم مرجع.",
                WebsiteUrl = "https://klangwerk.example.com",
                IsActive = true,
                IsFeatured = true
            };
            var bChronos = new Brand
            {
                Name = "Chronos Genève",
                Slug = "chronos-geneve",
                LogoUrl = "/images/catalog/smartwatch.jpg",
                Description = "Swiss-engineered grade-5 titanium connected horology with sapphire optics.",
                DescriptionFa = "تلفیق ساعت‌سازی سوئیسی با بدنه تیتانیوم درجه ۵ و فناوری هوشمند.",
                WebsiteUrl = "https://chronos.example.com",
                IsActive = true,
                IsFeatured = true
            };
            var bOptika = new Brand
            {
                Name = "Optika Wetzlar",
                Slug = "optika-wetzlar",
                LogoUrl = "/images/catalog/camera.jpg",
                Description = "Full-frame optical instruments machined from solid magnesium-aluminum alloy.",
                DescriptionFa = "ابزارهای اپتیکی فول‌فریم ساخته‌شده از آلیاژ منیزیم و آلومینیوم.",
                WebsiteUrl = "https://optika.example.com",
                IsActive = true,
                IsFeatured = true
            };
            var bMilano = new Brand
            {
                Name = "Atelier Milano",
                Slug = "atelier-milano",
                LogoUrl = "/images/catalog/leather-folio.jpg",
                Description = "Vegetable-tanned full-grain Tuscan leather goods and architectural desk accessories.",
                DescriptionFa = "محصولات چرم طبیعی دست‌دوز ایتالیایی و اکسسوری‌های میز کار.",
                WebsiteUrl = "https://milano.example.com",
                IsActive = true,
                IsFeatured = true
            };
            var bNordic = new Brand
            {
                Name = "Nordic Form",
                Slug = "nordic-form",
                LogoUrl = "/images/catalog/desk-lamp.jpg",
                Description = "Scandinavian lighting, tactile ceremony instruments, and calm smart-home architecture.",
                DescriptionFa = "روشنایی اسکاندیناوی و تجهیزات خانه هوشمند مینیمال.",
                WebsiteUrl = "https://nordicform.example.com",
                IsActive = true,
                IsFeatured = true
            };

            db.Brands.AddRange(bAurelia, bKlang, bChronos, bOptika, bMilano, bNordic);

            // Categories (with Parent + Child hierarchy)
            var cAudio = new Category
            {
                Name = "Audio & Acoustics",
                NameFa = "صوتی و آکوستیک",
                Slug = "audio-acoustics",
                Description = "Reference wireless headphones and sculptural home acoustic systems.",
                DescriptionFa = "هدفون‌های بی‌سیم مرجع و سیستم‌های صوتی خانگی مجسمه‌گونه.",
                ImageUrl = "/images/catalog/headphones.jpg",
                DisplayOrder = 1,
                IsFeatured = true
            };
            var cHeadphones = new Category
            {
                Name = "Over-Ear Headphones",
                NameFa = "هدفون‌های روگوشی",
                Slug = "over-ear-headphones",
                Description = "Planar and beryllium driver flagship wireless headphones.",
                DescriptionFa = "هدفون‌های پرچم‌دار بی‌سیم با حذف نویز تطبیقی.",
                ImageUrl = "/images/catalog/headphones.jpg",
                ParentCategory = cAudio,
                DisplayOrder = 1
            };
            var cSpeakers = new Category
            {
                Name = "Architectural Speakers",
                NameFa = "اسپیکرهای معماری",
                Slug = "architectural-speakers",
                Description = "Room-filling omnidirectional acoustic sculptures.",
                DescriptionFa = "اسپیکرهای فراگیر با طراحی هنری.",
                ImageUrl = "/images/catalog/speaker.jpg",
                ParentCategory = cAudio,
                DisplayOrder = 2
            };

            var cWearables = new Category
            {
                Name = "Timepieces & Wearables",
                NameFa = "ساعت و پوشیدنی‌ها",
                Slug = "timepieces-wearables",
                Description = "Sapphire-crystal connected watches forged in grade-5 titanium.",
                DescriptionFa = "ساعت‌های هوشمند با شیشه یاقوت کبود و بدنه تیتانیوم.",
                ImageUrl = "/images/catalog/smartwatch.jpg",
                DisplayOrder = 2,
                IsFeatured = true
            };

            var cComputing = new Category
            {
                Name = "Computing & Workspace",
                NameFa = "محاسبات و میز کار",
                Slug = "computing-workspace",
                Description = "Precision-milled laptops, tactile mechanical keyboards, and wireless power.",
                DescriptionFa = "لپ‌تاپ‌های مهندسی‌شده، کیبوردهای مکانیکی و شارژرهای مغناطیسی.",
                ImageUrl = "/images/catalog/laptop.jpg",
                DisplayOrder = 3,
                IsFeatured = true
            };

            var cImaging = new Category
            {
                Name = "Imaging & Optics",
                NameFa = "تصویربرداری و اپتیک",
                Slug = "imaging-optics",
                Description = "Full-frame digital rangefinders and precision prime optics.",
                DescriptionFa = "دوربین‌های دیجیتال فول‌فریم و لنزهای دقیق.",
                ImageUrl = "/images/catalog/camera.jpg",
                DisplayOrder = 4,
                IsFeatured = true
            };

            var cLiving = new Category
            {
                Name = "Architectural Living",
                NameFa = "سبک زندگی و دکوراسیون",
                Slug = "architectural-living",
                Description = "Museum-grade task lighting, smart ambiance, and ritual instruments.",
                DescriptionFa = "چراغ‌های مطالعه مدرن، تجهیزات هوشمند محیطی و ابزارهای روزمره.",
                ImageUrl = "/images/catalog/desk-lamp.jpg",
                DisplayOrder = 5,
                IsFeatured = true
            };

            var cLeather = new Category
            {
                Name = "Executive Carry",
                NameFa = "کیف و اکسسوری چرم",
                Slug = "executive-carry",
                Description = "Full-grain Italian leather folios, sleeves, and travel companions.",
                DescriptionFa = "کاور لپ‌تاپ و کیف‌های چرم طبیعی دست‌دوز ایتالیا.",
                ImageUrl = "/images/catalog/leather-folio.jpg",
                DisplayOrder = 6,
                IsFeatured = true
            };

            db.Categories.AddRange(cAudio, cHeadphones, cSpeakers, cWearables, cComputing, cImaging, cLiving, cLeather);

            var tagFlagship = new Tag { Name = "Flagship", NameFa = "پرچم‌دار", Slug = "flagship" };
            var tagTitanium = new Tag { Name = "Titanium", NameFa = "تیتانیوم", Slug = "titanium" };
            var tagWireless = new Tag { Name = "Wireless", NameFa = "بی‌سیم", Slug = "wireless" };
            var tagLimited = new Tag { Name = "Limited Edition", NameFa = "نسخه محدود", Slug = "limited-edition" };
            db.Tags.AddRange(tagFlagship, tagTitanium, tagWireless, tagLimited);

            var products = new List<Product>
            {
                CreateSeedProduct(
                    name: "Aurelia H1 Reference Wireless Headphones",
                    nameFa: "هدفون بی‌سیم مرجع اورلیا مدل H1",
                    slug: "aurelia-h1-reference-headphones",
                    sku: "AUR-AUD-H1",
                    shortDesc: "45mm beryllium drivers, adaptive studio ANC, brushed champagne titanium & lambskin cushions.",
                    shortDescFa: "درایورهای ۴۵ میلی‌متری بریلیوم، حذف نویز استودیویی و بالشتک‌های چرم طبیعی با فریم تیتانیوم.",
                    fullDesc: "Engineered for discerning audiophiles and frequent flyers, the Aurelia H1 pairs custom 45mm pure beryllium transducers with eight-microphone adaptive acoustic cancellation. Machined from aerospace aluminum and grade-5 titanium with breathable Italian lambskin ear pads for 42 hours of effortless listening.",
                    fullDescFa: "هدفون پرچم‌دار اورلیا H1 با درایورهای ۴۵ میلی‌متری بریلیوم خالص، صدای شفاف استودیویی و حذف نویز تطبیقی ۸ میکروفونه را در بدنه‌ای از تیتانیوم برس‌خورده و چرم نرم ایتالیایی ارائه می‌دهد. شارژدهی ۴۲ ساعته و پشتیبانی از کدک‌های Lossless.",
                    price: 649m,
                    discountedPrice: 579m,
                    stock: 28,
                    imageUrl: "/images/catalog/headphones.jpg",
                    brand: bKlang,
                    categories: [cAudio, cHeadphones],
                    tags: [tagFlagship, tagTitanium, tagWireless],
                    specs: new() { ["Driver"] = "45mm Beryllium Dynamic", ["Battery Life"] = "42 Hours (ANC On)", ["Connectivity"] = "Bluetooth 5.4 Lossless + USB-C DAC", ["Materials"] = "Grade-5 Titanium, Full-Grain Lambskin", ["Weight"] = "312g" },
                    featured: true, bestSeller: true, trending: true, specialOffer: true, soldCount: 142,
                    variants:
                    [
                        ("AUR-AUD-H1-CHP", "Champagne Titanium / Cream", "Champagne", "#D4B996", "Standard", 0m, 18),
                        ("AUR-AUD-H1-OBS", "Obsidian Anodized / Black", "Obsidian", "#18181B", "Standard", 0m, 10)
                    ]),

                CreateSeedProduct(
                    name: "Chronos Apex Titanium Smartwatch",
                    nameFa: "ساعت هوشمند تیتانیومی کرونوس اپکس",
                    slug: "chronos-apex-titanium-smartwatch",
                    sku: "CHR-WRB-APX",
                    shortDesc: "Domed sapphire crystal, grade-5 titanium 44mm case, 14-day autonomy, dual-band precision GPS.",
                    shortDescFa: "شیشه یاقوت کبود گنبدی، بدنه ۴۴ میلی‌متری تیتانیوم درجه ۵ و باتری ۱۴ روزه.",
                    fullDesc: "Bridging haute horlogerie and biometric intelligence, the Chronos Apex houses an LTPO micro-OLED display beneath anti-reflective domed Swiss sapphire crystal. Track HRV, sleep architecture, ECG, and multi-continent navigation with 10 ATM water resistance.",
                    fullDescFa: "تلفیق هنر ساعت‌سازی کلاسیک و پایش پیشرفته سلامت. مجهز به نمایشگر همیشه روشن زیر کریستال یاقوت کبود ضدبازتاب، مقاومت ۱۰۰ متری در برابر آب و شارژدهی بی‌نظیر ۱۴ روزه.",
                    price: 899m,
                    discountedPrice: null,
                    stock: 19,
                    imageUrl: "/images/catalog/smartwatch.jpg",
                    brand: bChronos,
                    categories: [cWearables],
                    tags: [tagFlagship, tagTitanium],
                    specs: new() { ["Case"] = "44mm Grade-5 Brushed Titanium", ["Crystal"] = "Domed Swiss Sapphire", ["Battery"] = "Up to 14 Days", ["Water Resistance"] = "10 ATM (100m)", ["Sensors"] = "ECG, SpO2, Skin Temp, Dual-Freq GPS" },
                    featured: true, bestSeller: true, trending: true, specialOffer: false, soldCount: 118,
                    variants:
                    [
                        ("CHR-WRB-APX-42", "Natural Titanium / 42mm", "Titanium", "#A1A1AA", "42mm", 0m, 9),
                        ("CHR-WRB-APX-46", "Natural Titanium / 46mm", "Titanium", "#A1A1AA", "46mm", 50m, 10)
                    ]),

                CreateSeedProduct(
                    name: "Klangwerk Monolith Wireless Speaker",
                    nameFa: "اسپیکر بی‌سیم خانگی کلانگ‌ورک مونولیث",
                    slug: "klangwerk-monolith-wireless-speaker",
                    sku: "KLG-SPK-MNL",
                    shortDesc: "360-degree room-calibrating acoustic sculpture in brushed bronze aluminum and Kvadrat wool.",
                    shortDescFa: "پخش صدای ۳۶۰ درجه با کالیبراسیون خودکار اتاق، بدنه آلومینیوم برنزی و پارچه پشمی آکوستیک.",
                    fullDesc: "Sculpted to anchor modern living spaces, Monolith projects 480 watts of holographic 360-degree sound through seven custom drivers. Active room compensation measures wall reflections in real time for uncolored bass and crystalline vocals.",
                    fullDescFa: "اسپیکر مونولیث با توان ۴۸۰ وات و هفت درایور اختصاصی، فضای خانه را با صدایی سه‌بعدی و دقیق پر می‌کند. سیستم کالیبراسیون هوشمند آکوستیک، صدا را بر اساس ابعاد اتاق تنظیم می‌کند.",
                    price: 1190m,
                    discountedPrice: 1049m,
                    stock: 12,
                    imageUrl: "/images/catalog/speaker.jpg",
                    brand: bKlang,
                    categories: [cAudio, cSpeakers],
                    tags: [tagFlagship, tagWireless],
                    specs: new() { ["Amplification"] = "480W Class-D Tri-Amp", ["Dispersion"] = "360° Active Room Calibration", ["Streaming"] = "AirPlay 2, Tidal Connect, Spotify, Roon Ready", ["Finish"] = "Brushed Bronze & Acoustic Wool" },
                    featured: true, bestSeller: true, trending: false, specialOffer: true, soldCount: 74,
                    variants:
                    [
                        ("KLG-SPK-MNL-BRZ", "Warm Bronze / Sand Wool", "Bronze", "#8C6D46", "Standard", 0m, 7),
                        ("KLG-SPK-MNL-SLV", "Natural Silver / Stone Wool", "Silver", "#D4D4D8", "Standard", 0m, 5)
                    ]),

                CreateSeedProduct(
                    name: "Optika M11 Full-Frame Rangefinder Camera",
                    nameFa: "دوربین دیجیتال فول‌فریم اپتیکا مدل M11",
                    slug: "optika-m11-rangefinder-camera",
                    sku: "OPT-CAM-M11",
                    shortDesc: "60MP BSI full-frame CMOS sensor, machined magnesium-brass body, 64GB internal UFS memory.",
                    shortDescFa: "حسگر ۶۰ مگاپیکسلی فول‌فریم BSI، بدنه ماشین‌کاری‌شده منیزیم و حافظه داخلی ۶۴ گیگابایت.",
                    fullDesc: "Pure photographic focus without distraction. The Optika M11 features a triple-resolution 60MP full-frame sensor with 15 stops of dynamic range, tactile mechanical shutter speed dial, and whisper-quiet leaf-grade damped shutter.",
                    fullDescFa: "شاهکار عکاسی مینیمال با حسگر ۶۰ مگاپیکسلی فول‌فریم و دامنه دینامیکی ۱۵ استاپ. بدنه فلزی تراش‌خورده با کنترل‌های مکانیکی دقیق برای ثبت ماندگارترین لحظات.",
                    price: 3490m,
                    discountedPrice: null,
                    stock: 4, // Low stock to highlight Low-Stock notifications!
                    imageUrl: "/images/catalog/camera.jpg",
                    brand: bOptika,
                    categories: [cImaging],
                    tags: [tagFlagship, tagLimited],
                    specs: new() { ["Sensor"] = "60.3MP Full-Frame BSI CMOS", ["Dynamic Range"] = "15 Stops", ["Internal Storage"] = "64GB + UHS-II SD", ["Body"] = "Machined Magnesium & Anodized Aluminum", ["Weight"] = "530g" },
                    featured: true, bestSeller: false, trending: true, specialOffer: false, soldCount: 39,
                    variants:
                    [
                        ("OPT-CAM-M11-BLK", "Matte Black Paint", "Matte Black", "#111113", "Body + 35mm f/2", 0m, 4)
                    ]),

                CreateSeedProduct(
                    name: "Nordic Form Cantilever Marble Task Lamp",
                    nameFa: "چراغ مطالعه معماری نوردیک فرم با پایه مرمر",
                    slug: "nordic-form-cantilever-desk-lamp",
                    sku: "NRD-LGT-CNT",
                    shortDesc: "CRI 98 museum-spectrum LED array, touchless dimming gesture bar, solid Carrara marble base.",
                    shortDescFa: "نورپردازی استاندارد موزه‌ای CRI 98، تنظیم نور لمسی و پایه سنگ مرمر طبیعی کارارا.",
                    fullDesc: "Counterbalanced with architectural grace, this ultra-slender anodized champagne-gold luminaire casts glare-free CRI 98 warm-to-daylight illumination across workspaces. Anchored by a hand-honed Italian Carrara marble cylinder.",
                    fullDescFa: "چراغ مطالعه فوق‌باریک با بازوی آلومینیوم آنودایزشده طلایی شامپاینی و پایه سنگ مرمر طبیعی. دارای شاخص نمود رنگ ۹۸ برای جلوگیری از خستگی چشم و دیمر پیوسته دمای رنگ.",
                    price: 420m,
                    discountedPrice: 369m,
                    stock: 22,
                    imageUrl: "/images/catalog/desk-lamp.jpg",
                    brand: bNordic,
                    categories: [cLiving],
                    tags: [tagFlagship],
                    specs: new() { ["Color Rendering"] = "CRI 98+ Museum Grade", ["Color Temp"] = "2700K – 5000K Stepless", ["Base"] = "Solid Italian Carrara Marble", ["Dimensions"] = "54 x 42 x 14 cm" },
                    featured: true, bestSeller: false, trending: true, specialOffer: true, soldCount: 61),

                CreateSeedProduct(
                    name: "Aurelia Book Pro 15 Unibody Workstation",
                    nameFa: "لپ‌تاپ پرچم‌دار اورلیا بوک پرو ۱۵ اینچ",
                    slug: "aurelia-book-pro-15-workstation",
                    sku: "AUR-CMP-BP15",
                    shortDesc: "15.3-inch 120Hz Tandem OLED display, CNC unibody aluminum chassis, 22-hour battery endurance.",
                    shortDescFa: "نمایشگر ۱۵.۳ اینچی Tandem OLED با نرخ ۱۲۰ هرتز، بدنه یکپارچه آلومینیومی و باتری ۲۲ ساعته.",
                    fullDesc: "Precision-milled from a single billet of recycled 6000-series aluminum, Aurelia Book Pro 15 delivers silent workstation compute, a 1600-nit anti-reflective Tandem OLED studio display, and six-speaker spatial acoustics.",
                    fullDescFa: "تراش‌خورده از یک بلوک یکپارچه آلومینیوم سری ۶۰۰۰ با نمایشگر خیره‌کننده ۱۲۰ هرتزی OLED، عملکرد بی‌صدا و فوق‌سریع برای طراحان، مهندسان و مدیران.",
                    price: 2299m,
                    discountedPrice: 2099m,
                    stock: 15,
                    imageUrl: "/images/catalog/laptop.jpg",
                    brand: bAurelia,
                    categories: [cComputing],
                    tags: [tagFlagship],
                    specs: new() { ["Display"] = "15.3\" 3.2K 120Hz Tandem OLED", ["Memory"] = "32GB Unified LPDDR5X", ["Storage"] = "1TB NVMe Gen5 SSD", ["Battery"] = "Up to 22 Hours", ["Weight"] = "1.48 kg" },
                    featured: true, bestSeller: true, trending: true, specialOffer: true, soldCount: 95,
                    variants:
                    [
                        ("AUR-CMP-BP15-1TB", "Platinum Silver / 32GB / 1TB", "Platinum Silver", "#E4E4E7", "1TB", 0m, 10),
                        ("AUR-CMP-BP15-2TB", "Space Obsidian / 64GB / 2TB", "Space Obsidian", "#27272A", "2TB", 400m, 5)
                    ]),

                CreateSeedProduct(
                    name: "Atelier Milano Tuscan Leather Executive Folio",
                    nameFa: "کاور و کیف چرم طبیعی دست‌دوز آتلیه میلانو",
                    slug: "atelier-milano-tuscan-leather-folio",
                    sku: "MLN-LTH-FLO",
                    shortDesc: "Hand-stitched full-grain vegetable-tanned saddle leather sleeve for 14\"–16\" laptops & documents.",
                    shortDescFa: "دوخت دست از چرم تمام‌لایه گیاهی توسکانی با یراق‌آلات برنجی برس‌خورده مناسب لپ‌تاپ ۱۴ تا ۱۶ اینچ.",
                    fullDesc: "Crafted in small batches outside Florence, this executive portfolio combines supple vegetable-tanned saddle leather with microfiber suede lining, concealed magnetic closure, and dedicated organization for documents, stylus, and cards.",
                    fullDescFa: "ساخته‌شده در کارگاه‌های چرم‌دوزی فلورانس از چرم طبیعی که با گذشت زمان جلوه‌ای زیباتر پیدا می‌کند. دارای آستر جیر نرم محافظ و قفل مغناطیسی مخفی.",
                    price: 340m,
                    discountedPrice: null,
                    stock: 31,
                    imageUrl: "/images/catalog/leather-folio.jpg",
                    brand: bMilano,
                    categories: [cLeather],
                    tags: [tagLimited],
                    specs: new() { ["Material"] = "Full-Grain Tuscan Vegetable-Tanned Leather", ["Lining"] = "Alcantara Microsuede", ["Hardware"] = "Solid Brushed Brass", ["Compatibility"] = "Up to 16-inch Laptops" },
                    featured: false, bestSeller: true, trending: false, specialOffer: false, soldCount: 88,
                    variants:
                    [
                        ("MLN-LTH-FLO-TAN", "Saddle Cognac / 15-16\"", "Cognac", "#9A5B25", "16-inch", 0m, 20),
                        ("MLN-LTH-FLO-ESP", "Espresso Dark / 14\"", "Espresso", "#3E2723", "14-inch", -20m, 11)
                    ]),

                CreateSeedProduct(
                    name: "Aurelia Valet Qi2 Titanium Charging Dock",
                    nameFa: "استند شارژ بی‌سیم مغناطیسی تیتانیومی اورلیا Qi2",
                    slug: "aurelia-valet-qi2-titanium-charging-dock",
                    sku: "AUR-CMP-VLT",
                    shortDesc: "Dual 15W Qi2 magnetic fast wireless charger sculpted from solid titanium and travertine.",
                    shortDescFa: "شارژر سریع بی‌سیم دوگانه ۱۵ واتی استاندارد Qi2 با بدنه تیتانیوم و سینی تراورتن.",
                    fullDesc: "Eliminate desk cable clutter with weighted precision. Delivers certified 15W Qi2 magnetic wireless power to your phone and wireless earbuds simultaneously while cradling everyday carry essentials in a lined valet recess.",
                    fullDescFa: "پایان شلوغی کابل‌ها روی میز کار. پشتیبانی همزمان از شارژ مغناطیسی سریع ۱۵ واتی برای گوشی و هدفون همراه با سینی مخصوص ساعت و اکسسوری‌های روزمره.",
                    price: 229m,
                    discountedPrice: 189m,
                    stock: 34,
                    imageUrl: "/images/catalog/charging-valet.jpg",
                    brand: bAurelia,
                    categories: [cComputing, cLiving],
                    tags: [tagTitanium, tagWireless],
                    specs: new() { ["Wireless Output"] = "15W Qi2 Certified + 5W Aux Pad", ["Input"] = "USB-C PD 30W Adapter Included", ["Body"] = "CNC Titanium & Natural Stone Base" },
                    featured: false, bestSeller: true, trending: true, specialOffer: true, soldCount: 164),

                CreateSeedProduct(
                    name: "Aurelia Type-75 Machined Mechanical Keyboard",
                    nameFa: "کیبورد مکانیکی آلومینیومی اورلیا مدل Type-75",
                    slug: "aurelia-type-75-mechanical-keyboard",
                    sku: "AUR-CMP-K75",
                    shortDesc: "Gasket-mounted CNC matte-obsidian aluminum 75% wireless keyboard with solid brass rotary dial.",
                    shortDescFa: "کیبورد بی‌سیم مکانیکی ۷۵ درصد با بدنه آلومینیوم ماشین‌کاری‌شده و پیچ تنظیم صدای برنجی.",
                    fullDesc: "Acoustic typing nirvana. Weighing 1.9 kg of bead-blasted anodized aluminum with a solid knurled brass volume encoder, hot-swappable lubricated linear switches, PBT keycaps, and tri-mode wireless connectivity.",
                    fullDescFa: "تجربه تایپ بی‌نظیر با ساختار گسکت‌مانت، بدنه ۱.۹ کیلوگرمی آلومینیوم آنودایز مات، سوییچ‌های خطی روانکاری‌شده و اتصال سه‌حالته بی‌سیم و سیمی.",
                    price: 379m,
                    discountedPrice: null,
                    stock: 3, // Low stock alert item!
                    imageUrl: "/images/catalog/keyboard.jpg",
                    brand: bAurelia,
                    categories: [cComputing],
                    tags: [tagFlagship, tagWireless],
                    specs: new() { ["Layout"] = "75% Compact + Solid Brass Encoder", ["Mount"] = "Poron Gasket Structure", ["Connectivity"] = "2.4GHz Low-Latency, BT 5.3, USB-C", ["Weight"] = "1.92 kg" },
                    featured: true, bestSeller: false, trending: true, specialOffer: false, soldCount: 79),

                CreateSeedProduct(
                    name: "Nordic Form Aura Smart Scent & Ambient Hub",
                    nameFa: "دیفیوزر هوشمند و نور محیطی نوردیک فرم مدل Aura",
                    slug: "nordic-form-aura-ambient-hub",
                    sku: "NRD-LVG-AUR",
                    shortDesc: "Cold-nebulizing botanical diffuser & warm circadian ambient light in fluted smoked glass.",
                    shortDescFa: "پخش‌کننده عطر سرد بدون آب همراه با نور محیطی گرم در محفظه شیشه دودی شیاردار.",
                    fullDesc: "Aura transforms interior atmosphere through waterless cold-air micro-nebulization and a candle-warm 2200K circadian glow. Schedule scent rituals silently from your phone or tactile bronze top ring.",
                    fullDescFa: "ترکیب هنر شیشه‌گری مدرن و فناوری خانه هوشمند؛ پخش عطر خالص بدون نیاز به آب همراه با نور ملایم ۲۲۰۰ کلوین برای آرامش شبانه.",
                    price: 260m,
                    discountedPrice: 219m,
                    stock: 25,
                    imageUrl: "/images/catalog/diffuser-hub.jpg",
                    brand: bNordic,
                    categories: [cLiving],
                    tags: [tagWireless],
                    specs: new() { ["Coverage"] = "Up to 95 m²", ["Technology"] = "Waterless Cold-Air Nebulization", ["Materials"] = "Mouth-Blown Fluted Glass & Brushed Bronze" },
                    featured: false, bestSeller: false, trending: true, specialOffer: true, soldCount: 52),

                CreateSeedProduct(
                    name: "Nordic Form Precision Pour-Over Ritual Set",
                    nameFa: "ست دم‌آوری قهوه تخصصی نوردیک فرم",
                    slug: "nordic-form-precision-pour-over-set",
                    sku: "NRD-LVG-CFE",
                    shortDesc: "Double-walled matte ceramic dripper, borosilicate carafe, and brushed steel stand.",
                    shortDescFa: "دریپر سرامیکی دوجداره مات، سرور شیشه‌ای بوروسیلیکات و استند استیل برس‌خورده.",
                    fullDesc: "Thermal stability meets architectural poise. The double-walled matte black porcelain dripper maintains optimal 93°C extraction temperature, suspended over a hand-blown borosilicate carafe by a brushed stainless frame.",
                    fullDescFa: "طراحی‌شده برای حفظ دقیق دمای عصاره‌گیری قهوه دمی؛ ترکیبی چشم‌نواز از سرامیک دوجداره مشکی مات، استیل ضدزنگ و شیشه مقاوم حرارتی.",
                    price: 185m,
                    discountedPrice: null,
                    stock: 40,
                    imageUrl: "/images/catalog/coffee-set.jpg",
                    brand: bNordic,
                    categories: [cLiving],
                    tags: [],
                    specs: new() { ["Capacity"] = "600ml (2–4 Cups)", ["Materials"] = "Double-Wall Porcelain, 304 Brushed Steel, Borosilicate Glass", ["Dishwasher Safe"] = "Yes" },
                    featured: false, bestSeller: false, trending: false, specialOffer: false, soldCount: 47),

                CreateSeedProduct(
                    name: "Aurelia Studio Desk Ecosystem Bundle",
                    nameFa: "مجموعه کامل میز کار استودیویی اورلیا",
                    slug: "aurelia-studio-desk-ecosystem-bundle",
                    sku: "AUR-BND-STD",
                    shortDesc: "Curated flagship pairing: H1 Reference Headphones, Cantilever Lamp, and Qi2 Valet Dock.",
                    shortDescFa: "پکیج ویژه کلکسیونی شامل هدفون مرجع H1، چراغ مطالعه مرمرین و شارژر تیتانیومی Qi2.",
                    fullDesc: "Transform your workspace in a single acquisition. Combines our flagship H1 Reference Headphones, the Carrara Marble Cantilever Task Lamp, and the Qi2 Titanium Charging Valet in coordinated champagne-titanium finishes.",
                    fullDescFa: "ست هماهنگ و کلکسیونی برای میزهای مدیریتی و خلاق؛ شامل سه محصول شاخص با فینیش تیتانیوم شامپاینی و سنگ طبیعی با قیمت ویژه.",
                    price: 1298m,
                    discountedPrice: 1090m,
                    stock: 8,
                    imageUrl: "/images/catalog/hero-desk.jpg",
                    brand: bAurelia,
                    categories: [cComputing, cAudio, cLiving],
                    tags: [tagFlagship, tagLimited],
                    specs: new() { ["Included"] = "H1 Headphones + Cantilever Lamp + Qi2 Titanium Valet", ["Warranty"] = "3-Year Aurelia Concierge Care" },
                    featured: true, bestSeller: true, trending: false, specialOffer: true, soldCount: 33)
            };

            db.Products.AddRange(products);

            foreach (var p in products)
            {
                db.InventoryTransactions.Add(new InventoryTransaction
                {
                    ProductId = p.Id,
                    QuantityChange = p.StockQuantity,
                    StockAfter = p.StockQuantity,
                    TransactionType = InventoryTransactionType.InitialSeed,
                    Note = "Initial catalog seed",
                    PerformedByUserId = admin.Id,
                    CreatedAt = DateTime.UtcNow.AddDays(-14)
                });
            }

            await db.SaveChangesAsync();

            // 6. Seed Coupons
            db.Coupons.AddRange(
                new Coupon
                {
                    Code = "AURELIA10",
                    Description = "10% privilege discount on orders over $100",
                    DiscountType = DiscountType.Percentage,
                    DiscountValue = 10m,
                    MinimumPurchaseAmount = 100m,
                    MaximumDiscountAmount = 250m,
                    UsageLimit = 500,
                    PerCustomerLimit = 3,
                    IsActive = true,
                    ExpiresAt = DateTime.UtcNow.AddYears(1)
                },
                new Coupon
                {
                    Code = "WELCOME50",
                    Description = "$50 off your first acquisition above $300",
                    DiscountType = DiscountType.FixedAmount,
                    DiscountValue = 50m,
                    MinimumPurchaseAmount = 300m,
                    UsageLimit = 200,
                    PerCustomerLimit = 1,
                    IsActive = true,
                    ExpiresAt = DateTime.UtcNow.AddYears(1)
                },
                new Coupon
                {
                    Code = "AUDIO15",
                    Description = "15% off Audio & Acoustics collection",
                    DiscountType = DiscountType.Percentage,
                    DiscountValue = 15m,
                    MinimumPurchaseAmount = 150m,
                    MaximumDiscountAmount = 300m,
                    ApplicableCategoryId = cAudio.Id,
                    IsActive = true,
                    ExpiresAt = DateTime.UtcNow.AddMonths(6)
                });
            await db.SaveChangesAsync();

            // 7. Seed Reviews
            var h1 = products[0];
            var watch = products[1];
            var speaker = products[2];
            var lamp = products[4];

            db.Reviews.AddRange(
                new Review
                {
                    ProductId = h1.Id,
                    UserId = elena.Id,
                    Rating = 5,
                    Title = "Unrivaled clarity and build quality",
                    Comment = "The brushed titanium headband and lambskin pads make every other flagship headphone feel like a plastic toy. Soundstage is extraordinarily wide and effortless.",
                    IsVerifiedPurchase = true,
                    Status = ReviewStatus.Approved,
                    AdminReply = "Thank you, Elena. We are delighted the H1 accompanies your studio sessions.",
                    CreatedAt = DateTime.UtcNow.AddDays(-5)
                },
                new Review
                {
                    ProductId = watch.Id,
                    UserId = aria.Id,
                    Rating = 5,
                    Title = "Finally a smartwatch worthy of a mechanical collection",
                    Comment = "Twelve days into wearing the Chronos Apex and I still have 18% battery remaining. The domed sapphire catches light like a Swiss dress watch.",
                    IsVerifiedPurchase = true,
                    Status = ReviewStatus.Approved,
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                },
                new Review
                {
                    ProductId = speaker.Id,
                    UserId = elena.Id,
                    Rating = 5,
                    Title = "A sculptural centerpiece with breathtaking bass",
                    Comment = "Room calibration made an immediate difference in our loft with floor-to-ceiling glass. Warm, articulate, and visually stunning.",
                    IsVerifiedPurchase = true,
                    Status = ReviewStatus.Approved,
                    CreatedAt = DateTime.UtcNow.AddDays(-2)
                },
                new Review
                {
                    ProductId = lamp.Id,
                    UserId = aria.Id,
                    Rating = 4,
                    Title = "Museum-quality lighting on my drafting table",
                    Comment = "The Carrara marble base is substantial and the touchless dimming gesture feels magical.",
                    IsVerifiedPurchase = true,
                    Status = ReviewStatus.Approved,
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                });

            h1.AverageRating = 5.0m; h1.ReviewCount = 1;
            watch.AverageRating = 5.0m; watch.ReviewCount = 1;
            speaker.AverageRating = 5.0m; speaker.ReviewCount = 1;
            lamp.AverageRating = 4.0m; lamp.ReviewCount = 1;
            await db.SaveChangesAsync();

            // 8. Seed Sample Orders & Payments across recent days
            var stdShipping = await db.ShippingMethods.FirstAsync();
            await CreateSeedOrderAsync(db, elena, "AUR-20261114-10421", h1, 1, OrderStatus.Delivered, stdShipping, daysAgo: 4, carrier: "DHL Express", tracking: "DHL-994820184");
            await CreateSeedOrderAsync(db, aria, "AUR-20261116-20894", watch, 1, OrderStatus.Shipped, stdShipping, daysAgo: 2, carrier: "FedEx Priority", tracking: "FDX-773910442");
            await CreateSeedOrderAsync(db, elena, "AUR-20261117-30512", speaker, 1, OrderStatus.Processing, stdShipping, daysAgo: 1, carrier: null, tracking: null);

            // 9. Seed Blog Categories & Posts
            var bcDesign = new BlogCategory { Name = "Industrial Design", NameFa = "طراحی صنعتی", Slug = "industrial-design", Description = "Materials, tolerances, and quiet luxury." };
            var bcAudio = new BlogCategory { Name = "Acoustic Craft", NameFa = "مهندسی صدا", Slug = "acoustic-craft", Description = "Behind our reference sound signature." };
            var bcWorkspace = new BlogCategory { Name = "Calm Workspaces", NameFa = "فضای کار مینیمال", Slug = "calm-workspaces", Description = "Curating distraction-free environments." };
            db.BlogCategories.AddRange(bcDesign, bcAudio, bcWorkspace);

            db.BlogPosts.AddRange(
                new BlogPost
                {
                    Category = bcDesign,
                    Title = "Why Grade-5 Titanium Defines Modern Heirloom Electronics",
                    TitleFa = "چرا تیتانیوم درجه ۵ آینده محصولات لوکس ماندگار را رقم می‌زند",
                    Slug = "why-grade-5-titanium-defines-modern-electronics",
                    Excerpt = "Exploring the strength-to-weight mastery, thermal neutrality, and timeless patina of CNC-milled titanium.",
                    ExcerptFa = "بررسی نسبت استحکام به وزن، حس لمسی منحصربه‌فرد و ماندگاری بالای تیتانیوم تراش‌خورده در طراحی صنعتی مدرن.",
                    Content = "True luxury is measured in decades, not product cycles. When our industrial design studio began prototyping the Aurelia H1 and Chronos Apex, conventional stamped plastics and thin anodized veneers were immediately ruled out.\n\nGrade-5 titanium (Ti-6Al-4V) requires slow, multi-axis CNC machining and diamond-slurry brushing, yet rewards its owner with unmatched structural rigidity at half the mass of stainless steel. Resistant to corrosion and warm to the human touch, every chamfer reflects light with understated architectural calm.",
                    ContentFa = "اصالت واقعی در طول عمر و کیفیت ساخت سنجیده می‌شود، نه چرخه‌های کوتاه مصرفی. در استودیوی طراحی اورلیا، انتخاب تیتانیوم درجه ۵ به معنای ترکیب استحکام فضایی با وزنی سبک و حسی گرم در تماس با دست است.\n\nفرآیند ماشین‌کاری دقیق چندمحوره و برس‌کاری الماسی باعث می‌شود هر لبه با ظرافتی خیره‌کننده نور را بازتاب دهد و سال‌ها بدون افت کیفیت همراه شما بماند.",
                    CoverImageUrl = "/images/catalog/smartwatch.jpg",
                    AuthorName = "Clara Lindqvist, Head of Materials",
                    ReadingTimeMinutes = 5,
                    IsPublished = true,
                    PublishedAt = DateTime.UtcNow.AddDays(-8)
                },
                new BlogPost
                {
                    Category = bcAudio,
                    Title = "The Architecture of Silence: Inside Adaptive Acoustic Cancellation",
                    TitleFa = "معماری سکوت: نگاهی به فناوری حذف نویز استودیویی",
                    Slug = "architecture-of-silence-adaptive-acoustics",
                    Excerpt = "How pure beryllium transducers preserve micro-dynamics while eliminating cabin rumble.",
                    ExcerptFa = "چگونه درایورهای بریلیوم خالص جزئیات موسیقی را در کنار حذف هوشمند نویز محیط حفظ می‌کنند.",
                    Content = "Conventional noise-cancelling headphones often trade musicality for silence, compressing dynamic range and introducing eardrum pressure. By pairing ultra-rigid 45mm beryllium domes with phase-accurate DSP algorithms sampling ambient acoustics 48,000 times per second, the H1 erases low-frequency fatigue while preserving every breath of a chamber recording.",
                    ContentFa = "بسیاری از هدفون‌های حذف نویز معمولی، سکوت را به قیمت فشرده‌شدن پویایی موسیقی ارائه می‌دهند. در طراحی H1 با بهره‌گیری از دیافراگم فوق‌سبک بریلیوم و پردازشگر صوتی با نمونه‌برداری ۴۸ هزار بار در ثانیه، سکوتی طبیعی بدون فشار گوش فراهم شده است.",
                    CoverImageUrl = "/images/catalog/headphones.jpg",
                    AuthorName = "Henrik Weber, Chief Acoustic Engineer",
                    ReadingTimeMinutes = 6,
                    IsPublished = true,
                    PublishedAt = DateTime.UtcNow.AddDays(-4)
                },
                new BlogPost
                {
                    Category = bcWorkspace,
                    Title = "Designing the Distraction-Free Architectural Desk",
                    TitleFa = "اصول چیدمان میز کار آرام و بدون حواس‌پرتی",
                    Slug = "designing-the-distraction-free-architectural-desk",
                    Excerpt = "Three lighting, tactile, and cable-management principles for deep creative work.",
                    ExcerptFa = "سه اصل کلیدی در نورپردازی، انتخاب متریال طبیعی و حذف کابل‌های مزاحم برای تمرکز عمیق.",
                    Content = "A serene workspace invites focused thought. Begin with high-CRI directional task lighting anchored in natural stone to reduce visual strain after dusk. Pair fewer, heavier tactile instruments—machined aluminum input devices, full-grain leather surfaces, and consolidated Qi2 magnetic power—so every object on your desk earns its footprint.",
                    ContentFa = "یک میز کار خلوت و حساب‌شده، ذهن را برای خلاقیت عمیق آماده می‌کند. استفاده از نور استاندارد CRI بالا، متریال‌های اصیل مانند سنگ طبیعی و آلومینیوم مات، و حذف کامل کابل‌ها با استندهای مغناطیسی Qi2، فضای کار را به محیطی الهام‌بخش تبدیل می‌کند.",
                    CoverImageUrl = "/images/catalog/hero-desk.jpg",
                    AuthorName = "Aurelia Editorial",
                    ReadingTimeMinutes = 4,
                    IsPublished = true,
                    PublishedAt = DateTime.UtcNow.AddDays(-1)
                });

            db.NewsletterSubscribers.AddRange(
                new NewsletterSubscriber { Email = "elena@aurelia.store", PreferredLanguage = "en", IsActive = true },
                new NewsletterSubscriber { Email = "aria@aurelia.store", PreferredLanguage = "fa", IsActive = true });

            db.ContactMessages.Add(new ContactMessage
            {
                FullName = "Marcus Sterling",
                Email = "m.sterling@architects.example.com",
                Phone = "+1 (212) 555-0183",
                Subject = "Corporate Studio Procurement Inquiry",
                Message = "We are outfitting twelve executive design suites in Zurich and would like a tailored quote for Cantilever Marble Task Lamps and Valet Qi2 Docks.",
                Status = ContactMessageStatus.New,
                CreatedAt = DateTime.UtcNow.AddHours(-12)
            });

            db.AuditLogs.Add(new AuditLog
            {
                UserId = admin.Id,
                UserEmail = admin.Email,
                Action = "System.DatabaseSeeded",
                EntityName = "System",
                EntityId = "InitialSeed",
                DetailsJson = JsonSerializer.Serialize(new { Products = products.Count, Brands = 6, Categories = 8 }),
                CreatedAt = DateTime.UtcNow
            });

            await db.SaveChangesAsync();
            logger.LogInformation("Aurelia Commerce database seeded with {ProductCount} flagship products.", products.Count);
        }
    }

    private static async Task<ApplicationUser> EnsureUserAsync(
        UserManager<ApplicationUser> userManager,
        string email,
        string password,
        string firstName,
        string lastName,
        string phone,
        string[] roles)
    {
        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                FirstName = firstName,
                LastName = lastName,
                PhoneNumber = phone,
                EmailConfirmed = true,
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            var res = await userManager.CreateAsync(user, password);
            if (!res.Succeeded)
            {
                throw new InvalidOperationException($"Failed to seed user {email}: {string.Join(", ", res.Errors.Select(e => e.Description))}");
            }
        }

        foreach (var role in roles)
        {
            if (!await userManager.IsInRoleAsync(user, role))
                await userManager.AddToRoleAsync(user, role);
        }

        return user;
    }

    private static Product CreateSeedProduct(
        string name,
        string nameFa,
        string slug,
        string sku,
        string shortDesc,
        string shortDescFa,
        string fullDesc,
        string fullDescFa,
        decimal price,
        decimal? discountedPrice,
        int stock,
        string imageUrl,
        Brand brand,
        IReadOnlyList<Category> categories,
        IReadOnlyList<Tag> tags,
        Dictionary<string, string> specs,
        bool featured,
        bool bestSeller,
        bool trending,
        bool specialOffer,
        int soldCount,
        IReadOnlyList<(string Sku, string Name, string Color, string ColorHex, string Size, decimal PriceAdj, int Stock)>? variants = null)
    {
        var product = new Product
        {
            Name = name,
            NameFa = nameFa,
            Slug = slug,
            Sku = sku,
            ShortDescription = shortDesc,
            ShortDescriptionFa = shortDescFa,
            FullDescription = fullDesc,
            FullDescriptionFa = fullDescFa,
            Price = price,
            DiscountedPrice = discountedPrice,
            StockQuantity = stock,
            LowStockThreshold = 5,
            PrimaryImageUrl = imageUrl,
            Brand = brand,
            Weight = 0.85m,
            Dimensions = "24.0 x 18.5 x 8.0 cm",
            SpecificationsJson = JsonSerializer.Serialize(specs),
            IsFeatured = featured,
            IsBestSeller = bestSeller,
            IsTrending = trending,
            IsSpecialOffer = specialOffer,
            IsActive = true,
            AverageRating = 4.9m,
            ReviewCount = 0,
            SoldCount = soldCount,
            SeoTitle = $"{name} | AURELIA",
            SeoDescription = shortDesc,
            CreatedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 20)),
            UpdatedAt = DateTime.UtcNow,
            RowVersion = Guid.NewGuid().ToByteArray()
        };

        product.Images.Add(new ProductImage
        {
            Product = product,
            Url = imageUrl,
            AltText = name,
            DisplayOrder = 0,
            IsPrimary = true
        });

        for (var i = 0; i < categories.Count; i++)
        {
            product.ProductCategories.Add(new ProductCategory
            {
                Product = product,
                Category = categories[i],
                IsPrimary = i == 0
            });
        }

        foreach (var tag in tags)
        {
            product.ProductTags.Add(new ProductTag
            {
                Product = product,
                Tag = tag
            });
        }

        if (variants is not null)
        {
            foreach (var v in variants)
            {
                product.Variants.Add(new ProductVariant
                {
                    Product = product,
                    Sku = v.Sku,
                    Name = v.Name,
                    Color = v.Color,
                    ColorHex = v.ColorHex,
                    Size = v.Size,
                    PriceAdjustment = v.PriceAdj,
                    StockQuantity = v.Stock,
                    IsActive = true,
                    RowVersion = Guid.NewGuid().ToByteArray()
                });
            }
        }

        return product;
    }

    private static async Task CreateSeedOrderAsync(
        StoreDbContext db,
        ApplicationUser customer,
        string orderNumber,
        Product product,
        int qty,
        OrderStatus status,
        ShippingMethod shipping,
        int daysAgo,
        string? carrier,
        string? tracking)
    {
        var created = DateTime.UtcNow.AddDays(-daysAgo);
        var unitPrice = product.EffectivePrice;
        var subtotal = unitPrice * qty;
        var shipFee = subtotal >= 250m ? 0m : shipping.BaseCost;
        var tax = Math.Round(subtotal * 0.085m, 2);
        var total = subtotal + shipFee + tax;

        var order = new Order
        {
            OrderNumber = orderNumber,
            UserId = customer.Id,
            CustomerEmail = customer.Email!,
            CustomerFullName = customer.FullName,
            CustomerPhone = customer.PhoneNumber ?? "+1 (212) 555-0100",
            ShippingAddressLine1 = "432 Park Avenue, Suite 48B",
            ShippingCity = "New York",
            ShippingState = "NY",
            ShippingPostalCode = "10022",
            ShippingCountry = "United States",
            ShippingMethodId = shipping.Id,
            ShippingMethodName = shipping.Name,
            CarrierName = carrier,
            TrackingNumber = tracking,
            Subtotal = subtotal,
            DiscountAmount = 0m,
            ShippingAmount = shipFee,
            TaxAmount = tax,
            TotalAmount = total,
            Currency = "USD",
            Status = status,
            CreatedAt = created,
            UpdatedAt = created.AddHours(2),
            PaidAt = created.AddMinutes(2),
            ShippedAt = status is OrderStatus.Shipped or OrderStatus.Delivered ? created.AddHours(8) : null,
            DeliveredAt = status == OrderStatus.Delivered ? created.AddDays(2) : null
        };

        order.Items.Add(new OrderItem
        {
            Order = order,
            ProductId = product.Id,
            ProductName = product.Name,
            ProductSlug = product.Slug,
            Sku = product.Sku,
            ImageUrl = product.PrimaryImageUrl,
            UnitPrice = unitPrice,
            Quantity = qty,
            TotalPrice = subtotal
        });

        order.StatusHistory.Add(new OrderStatusHistory
        {
            Order = order,
            Status = OrderStatus.Paid,
            Note = "Payment verified via AureliaMockVault.",
            ChangedByEmail = customer.Email,
            CreatedAt = created.AddMinutes(2)
        });

        if (status != OrderStatus.Paid)
        {
            order.StatusHistory.Add(new OrderStatusHistory
            {
                Order = order,
                Status = status,
                Note = $"Order progressed to {status}.",
                ChangedByEmail = "admin@aurelia.store",
                CreatedAt = created.AddHours(8)
            });
        }

        var extPayId = $"pay_seed_{orderNumber[^5..]}";
        var payment = new Payment
        {
            Order = order,
            Provider = "AureliaMockVault",
            PaymentMethod = "CreditCard",
            ExternalPaymentId = extPayId,
            VerificationTokenHash = "SEED_VERIFIED",
            Amount = total,
            Currency = "USD",
            Status = PaymentStatus.Succeeded,
            CreatedAt = created,
            CompletedAt = created.AddMinutes(2)
        };
        payment.Transactions.Add(new PaymentTransaction
        {
            Payment = payment,
            TransactionType = PaymentTransactionType.Verification,
            ExternalReference = $"cap_seed_{orderNumber[^5..]}",
            Amount = total,
            Status = "Succeeded",
            CreatedAt = created.AddMinutes(2)
        });

        db.Orders.Add(order);
        db.Payments.Add(payment);
        await db.SaveChangesAsync();
    }
}
