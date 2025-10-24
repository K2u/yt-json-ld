// src\routes\api\scan\+server.js
import puppeteer from 'puppeteer';

export async function POST({ request }) {
    const { url, source } = await request.json();

    const videoId = url.trim();
    if (!videoId || videoId.length < 5) {
        return new Response(
            JSON.stringify({ error: 'Zadej platné ID YouTube videa' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

    let browser;
    try {
        browser = await puppeteer.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        const page = await browser.newPage();
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0 Safari/537.36'
        );

        await page.goto(videoUrl, {
            waitUntil: 'domcontentloaded',
            timeout: 20000
        });

        await Promise.allSettled([
            page.waitForSelector('script[type="application/ld+json"]', {
                timeout: 10000
            }),
            page.waitForSelector('ytd-channel-name a', { timeout: 10000 }),
            page.waitForSelector('#avatar img', { timeout: 10000 })
        ]);

        const jsonLd = await page.evaluate(() => {
            const el = document.querySelector(
                'script[type="application/ld+json"]'
            );
            return el ? el.textContent : null;
        });

        const { channelName, channelLogo } = await page.evaluate(() => {
            const nameEl = document.querySelector('ytd-channel-name a');
            const logoEl = document.querySelector('#avatar img');
            return {
                channelName: nameEl ? nameEl.textContent.trim() : null,
                channelLogo: logoEl ? logoEl.src : null
            };
        });

        await browser.close();

        if (!jsonLd) {
            return new Response(
                JSON.stringify({
                    error: 'Na stránce nebyl nalezen JSON-LD blok.'
                }),
                { status: 404, headers: { 'Content-Type': 'application/json' } }
            );
        }

        let parsed;
        try {
            parsed = JSON.parse(jsonLd);
        } catch {
            return new Response(
                JSON.stringify({ error: 'Nevalidní JSON-LD obsah.' }),
                { status: 500, headers: { 'Content-Type': 'application/json' } }
            );
        }

        const videoObject = Array.isArray(parsed)
            ? parsed.find((item) => item['@type'] === 'VideoObject') ||
              parsed[0]
            : parsed;

        let publisher;

        if (source === 'jiny') {
            publisher = videoObject.publisher || null;

            if (!publisher) {
                if (videoObject.author) {
                    const authorName = Array.isArray(videoObject.author)
                        ? videoObject.author[0]?.name
                        : videoObject.author.name;
                    publisher = {
                        '@type': 'Organization',
                        name: authorName || channelName || 'Neznámý kanál'
                    };
                } else {
                    publisher = {
                        '@type': 'Organization',
                        name: channelName || 'Neznámý kanál'
                    };
                }
            }

            if (!publisher.logo) {
                publisher.logo = {
                    '@type': 'ImageObject',
                    url:
                        channelLogo ||
                        'https://www.gstatic.com/youtube/img/branding/youtubelogo/svg/youtubelogo.svg',
                    width: 48,
                    height: 48
                };
            }
        } else {
            const publishers = {
                suri: {
                    name: 'SURI.CZ',
                    logo: {
                        url: 'https://cdn.suri.cz/pfp/img/logo/suricz-oglogo.png',
                        width: 1200,
                        height: 1200
                    }
                },
                'povinne-ruceni': {
                    name: 'Povinnéručení.com',
                    logo: {
                        url: 'https://storage.googleapis.com/wp-resources/povinne-ruceni.com/2024/06/povinnerucenicom-og-logo.png',
                        width: 696,
                        height: 696
                    }
                },
                srovnator: {
                    name: 'Srovnátor.cz',
                    logo: {
                        url: 'https://cdn.suri.cz/pfp/img/logo/srovnatorcz-oglogo.png',
                        width: 1200,
                        height: 1200
                    }
                }
            };

            const selected = publishers[source];
            publisher = {
                '@type': 'Organization',
                name: selected.name,
                logo: {
                    '@type': 'ImageObject',
                    url: selected.logo.url,
                    width: selected.logo.width,
                    height: selected.logo.height
                }
            };
        }

        const data = {
            '@context': videoObject['@context'] || 'https://schema.org',
            '@type': videoObject['@type'] || 'VideoObject',
            name: videoObject.name,
            description: videoObject.description,
            thumbnailUrl: Array.isArray(videoObject.thumbnailUrl)
                ? videoObject.thumbnailUrl[0]
                : videoObject.thumbnailUrl,
            duration: videoObject.duration || null,
            contentUrl: videoObject.contentUrl || videoUrl,
            embedUrl:
                videoObject.embedUrl ||
                `https://www.youtube.com/embed/${videoId}`,
            uploadDate: videoObject.uploadDate,
            inLanguage: videoObject.inLanguage || 'cs',
            publisher
        };

        return new Response(JSON.stringify(data, null, 2), {
            status: 200,
            headers: { 'Content-Type': 'application/ld+json' }
        });
    } catch (err) {
        if (browser) await browser.close();
        console.error('❌ Puppeteer selhal:', err);
        return new Response(
            JSON.stringify({
                error: 'Nepodařilo se načíst stránku nebo Puppeteer selhal',
                detail: err.message
            }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
}
