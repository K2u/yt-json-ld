<script>
    /** @type {string} */
    let url = '47zgus8KOHE';

    /** @type {string} */
    let source = 'jiny';

    /** @type {object|null} */
    let video = null;

    /** @type {boolean} */
    let loading = false;

    /** @type {string} */
    let error = '';

    /**
     * Odesílá požadavek na API a ukládá výsledek
     * @returns {Promise<void>}
     */
    async function scanVideo() {
        error = '';
        video = null;
        loading = true;

        try {
            const res = await fetch('/api/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, source })
            });

            const data = await res.json();

            if (res.ok) {
                video = data;
            } else {
                error = data.error || 'Něco se pokazilo';
            }
        } catch (e) {
            error = 'Chyba při volání API: ' + e;
        }

        loading = false;
    }
</script>

<div class="container mx-auto overflow-x-hidden p-4 pt-10 lg:p-8 lg:pt-20">
    <h1>YouTube_scrapper</h1>
    <form on:submit|preventDefault={scanVideo} class="flex max-w-3xl flex-col space-y-4 rounded-4xl border-2 border-dashed border-gray-300 p-4">
        <!-- URL input -->
        <input type="text" bind:value={url} placeholder="Zadej ID videa (např. 47zgus8KOHE)" class="w-full !rounded-4xl" required />

        <!-- Radio tlačítka -->
        <div class="flex space-x-6">
            <label class="flex cursor-pointer items-center space-x-2">
                <input type="radio" name="source" bind:group={source} value="jiny" checked />
                <span>Jiný</span>
            </label>
            <label class="flex cursor-pointer items-center space-x-2">
                <input type="radio" name="source" bind:group={source} value="suri" />
                <span>Suri</span>
            </label>
            <label class="flex cursor-pointer items-center space-x-2">
                <input type="radio" name="source" bind:group={source} value="povinne-ruceni" />
                <span>Povinné ručení</span>
            </label>
            <label class="flex cursor-pointer items-center space-x-2">
                <input type="radio" name="source" bind:group={source} value="srovnator" />
                <span>Srovnátor</span>
            </label>
        </div>

        <!-- Tlačítko -->
        <button type="submit" class="btn self-start" disabled={loading}>
            {loading ? 'Načítání...' : 'Scan'}
        </button>
    </form>

    {#if error}
        <p class="mt-4 text-red-500">{error}</p>
    {/if}

    {#if loading}
        <div class="grid place-items-center py-30">
            <svg class="mr-3 -ml-1 size-8 animate-spin text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p class="mt-6 text-center">Načítám data z YouTube...</p>
        </div>
    {/if}

    {#if video}
        <div class="mt-6">
            <h2 class="mb-2 text-lg font-semibold">iframe + JSON-LD</h2>
            <pre class="mt-2 overflow-x-auto rounded-lg bg-gray-100 p-3 text-sm whitespace-pre-wrap">
&lt;!-- YouTube --&gt;
&lt;div&gt;
    &lt;iframe width=&quot;560&quot; height=&quot;315&quot; src=&quot;https://www.youtube.com/embed/{video.embedUrl?.split('/').pop() || url}&quot; title=&quot;YouTube video player&quot; frameborder=&quot;0&quot; allow=&quot;accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share&quot; referrerpolicy=&quot;strict-origin-when-cross-origin&quot; allowfullscreen&gt;&lt;/iframe&gt;
&lt;/div&gt;

&lt;script type="application/ld+json"&gt;<br />{JSON.stringify(video, null, 2)}<br />&lt;/script&gt;
&lt;!-- /YouTube --&gt;
</pre>
        </div>
    {/if}
</div>
