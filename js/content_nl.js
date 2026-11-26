/* Nederlandse teksten. Zelfde structuur als content.js: lijsten met een id worden op id gekoppeld, andere op volgorde.
   Ontbreekt hier een tekst, dan toont de site de Engelse versie. Titels van publicaties blijven Engels. */
window.SITE_NL = {
  role: "Machine learning voor 3D medische beeldvorming",
  tagline: "Ik leer computers <em>anatomie in 3D</em> te lezen: segmenteren, modelleren hoe ze verandert en simuleren hoe ze eruitziet.",
  about: "Ik begon in de elektrotechniek, met het ontwerpen van digitale schakelingen op FPGA’s, stapte over naar biomedische technologie en werk sindsdien aan AI voor medische beeldvorming: in Teheran, in Hongkong en nu in Nederland, waar ik aan de TU Delft en het Erasmus MC promoveer op 3D-modellen van de groeiende heup.",
  now: "Promovendus in het laatste jaar aan de TU Delft en het Erasmus MC, binnen HIPSTAR, een ERC Advanced Grant over heupdysplasie en artrose. Ik rond af in 2027.",
  open: "Ik sta open voor gesprekken over ML-functies in 3D-computervisie en medische beeldvorming.",
  based: "Gevestigd in Nederland.",
  languages: "Engels (vloeiend), Nederlands (in ontwikkeling), Perzisch.",
  data: {
    note: "De meshes van dijbeen en bekken zijn gemaakt van de expertcontouren van vier kinderen (1, 8, 12 en 16 jaar) en vereenvoudigd voor het web. CC BY 4.0."
  },

  routes: [
    {
      id: "vision", name: "Beeld", field: "Computervisie", fieldShort: "computervisie",
      short: "Snijd een CT-heup in drie vlakken",
      inst: "Drievlakkenviewer", hint: "sleep om te draaien · scroll om te zoomen · verschuif de vlakken in de notities",
      hook: "Annotaties zijn de bottleneck van medische beeldvorming. Elke nieuwe anatomie, leeftijdsgroep of scanner kan weken handmatig intekenen betekenen.",
      does: "Ik bouw segmentatie die weinig of geen handmatige annotaties nodig heeft: foundation models zoals SAM en SAM2, automatisch aangestuurd, en 2,5D-methoden die sterke 2D-modellen naar 3D-scans brengen.",
      challenge: {
        title: "Vind het heupgewricht",
        text: "Verschuif het axiale vlak tot beide heupkoppen in de doorsnede liggen. Klik daarna op een vorm in een doorsnede om te vragen wat het is.",
        win: "Beide heupkoppen gevonden. Eerst een structuur vinden en die dan door het volume volgen: dat is het idee achter mijn segmentatiepipelines."
      },
      evidence: [
        { k: "Gepubliceerd" },
        { k: "In revisie", t: "Botsegmentatie bij kinderen op MRI en CT met een model dat op volwassenen is getraind, zonder annotaties van kinderen" },
        { k: "Gepubliceerd", t: "CovidCTNet: open-source deep learning voor COVID-19-diagnose op CT", s: "npj Digital Medicine, 2021 · gedeeld eerste auteur" },
        { k: "Gepubliceerd", t: "3D-GAN en contrastive learning voor segmentatie van COVID-19 op CT" },
        { k: "Prijs", s: "2022, voor CovidCTNet" }
      ],
      bring: [
        "Segmentatie die werkt als gelabelde data schaars is",
        "Foundation models aanpassen aan medische beelden: SAM, SAM2 en self-supervised learning",
        "2D-, 2,5D- en 3D-strategieën voor CT en MRI, gekozen op basis van de data die je echt hebt"
      ]
    },
    {
      id: "meshes", name: "Meshes", field: "3D en meshes", fieldShort: "3D en meshes",
      short: "Vereenvoudig, verfijn en inspecteer een mesh",
      inst: "Mesh-werkbank", hint: "sleep om te draaien · scroll om te zoomen · rode randen: hier eindigde de CT-scan",
      hook: "Een segmentatie is maar het halve werk. Voxels omzetten in nette oppervlakken die je punt voor punt kunt vergelijken: daar lopen veel 3D-pipelines vast.",
      does: "Ik zet grote verzamelingen scans om in meshes en vormmodellen: marching cubes, automatische kwaliteitscontroles, smoothing, vereenvoudiging en dense correspondence.",
      challenge: {
        title: "Maak hem licht",
        text: "Vereenvoudig de heup tot een kwart van de driehoeken terwijl de gemiddelde oppervlaktefout onder 0,7 mm blijft. Kijk wat smoothing met de fout doet.",
        win: "Licht en nauwkeurig. De fout meten in plaats van op het plaatje te vertrouwen: zo houd ik mesh-pipelines eerlijk op grote schaal."
      },
      evidence: [
        { k: "Promotie", t: "Mesh- en vormmodelpipelines voor grote MRI-cohorten van kinderen, met automatische kwaliteitscontroles", s: "TU Delft en Erasmus MC" },
        { k: "Tool", t: "Een 3D-annotatietool om botsegmentaties te controleren en te corrigeren", s: "Gebouwd tijdens de promotie" },
        { k: "Onderwijs", t: "Mededocent van de pre-course over AI-gebaseerde vormrepresentatie" },
        { k: "Presentatie", t: "Mondelinge presentatie over 3D-heupontwikkeling bij kinderen", s: "CLINICCAI bij MICCAI 2026" }
      ],
      bring: [
        "Mesh-pipelines die standhouden op duizenden scans",
        "Dense correspondence en statistische vormmodellen",
        "VTK, PyVista en 3D-kwaliteitscontrole die problemen vroeg opmerkt"
      ]
    },
    {
      id: "generative", name: "Generatief", field: "Generatieve 3D", fieldShort: "generatieve 3D",
      short: "Raad een leeftijd en laat de ene heup overgaan in de volgende",
      inst: "Vormruimte", hint: "sleep om te draaien · scroll om te zoomen · elke stip is een punt op het botoppervlak",
      hook: "Anatomie is een verdeling. Elk bot verschilt van persoon tot persoon en blijft veranderen terwijl we groeien.",
      does: "Ik bouw generatieve modellen van 3D-anatomie: vormmodellen, variational autoencoders op meshes en puntenwolken, en flow matching die een vorm door de tijd beweegt en een bandbreedte aan uitkomsten geeft.",
      challenge: {
        title: "Raad de leeftijd",
        text: "Elke heup wordt even groot getoond, dus alleen de vorm blijft over. Raad de leeftijd van drie heupen. Twee keer binnen drie jaar is gewonnen.",
        win: "Vorm alleen verraadt de leeftijd al. Generatieve modellen leren precies zo’n signaal, en kunnen het vooruit in de tijd laten lopen."
      },
      evidence: [
        { k: "Geaccepteerd", t: "3D-heupontwikkeling bij kinderen", s: "CLINICCAI bij MICCAI 2026, mondeling" },
        { k: "Bezig", t: "Generatieve modellen van hoe de heup van één persoon in de tijd verandert", s: "Promotie, ERC HIPSTAR" },
        { k: "Verkenning", t: "Self-supervised (JEPA) embeddings voor 3D-geometrie", s: "Promotie" },
        { k: "Gepubliceerd", t: "3D-GAN voor CT-segmentatie" }
      ],
      bring: [
        "Generatieve modellen voor 3D-data: VAE’s, flow matching, puntenwolken",
        "Modellen die een bandbreedte aan uitkomsten geven en zeggen hoe zeker ze zijn",
        "Longitudinaal denken: verandering in de tijd modelleren"
      ]
    },
    {
      id: "simulation", name: "Simulatie", field: "Simulatie", fieldShort: "simulatie",
      short: "Draai het bot en zie de röntgenfoto ontstaan",
      inst: "Gesimuleerde röntgenfoto", hint: "sleep om het bot te draaien · het beeld wordt elk frame opnieuw berekend · beweeg erover om een straal te lezen",
      hook: "Klinieken lezen nog steeds 2D-projecties. 3D-modellen koppelen aan de 2D-beelden die artsen gebruiken, maakt 3D-onderzoek bruikbaar.",
      does: "Ik simuleer beelden vanuit 3D-anatomie: röntgenfoto’s en DXA-achtige projecties, om positionering, botdichtheid en de grenzen van een 2D-beeld te onderzoeken.",
      challenge: {
        title: "Lijn hem uit",
        text: "De patiënt ligt gedraaid. Draai het bot tot het bekken recht naar de bundel kijkt, een echt vooraanzicht binnen 3°. Beweeg daarna over het beeld om de botweg van een straal te lezen.",
        win: "Uitgelijnd. Positionering verandert wat een röntgenfoto laat zien, en met simulatie kan ik meten hoeveel."
      },
      evidence: [
        { k: "In ontwikkeling", t: "CT-naar-DXA-simulator, als basis om botdichtheid aan 3D-vorm toe te voegen", s: "Promotie" },
        { k: "Gepubliceerd", t: "Bewegingsschatting in k-space voor polaire fMRI" },
        { k: "Industrie", t: "Botleeftijd voorspellen uit DEXA-scans (UK Biobank)" },
        { k: "Fundament", t: "Elektrotechniek: signalen, digitale elektronica, FPGA-ontwerp" }
      ],
      bring: [
        "Beeldvorming met kennis van de fysica: CT, MRI k-space, röntgen en DXA",
        "Synthetische beelden om modellen te trainen en te valideren",
        "De verbinding tussen 3D-modellen en de 2D-beelden in de kliniek"
      ]
    },
    {
      id: "biomedical", name: "Biomedisch", field: "Biomedische technologie", fieldShort: "biomedische technologie",
      short: "Meet de heup met een schuifmaat",
      inst: "Meetbank", hint: "sleep om te draaien · scroll om te zoomen · klik op het bot om punten te zetten",
      hook: "Een meting is alleen bruikbaar als ze betrouwbaar is, en als je dat kunt laten zien.",
      does: "Ik zet 3D-botten om in klinische maten, zoals de grootte van de heupkop, de vorm van de hals, de diepte van de heupkom en hoeken, en test hun betrouwbaarheid voordat iemand erop verder bouwt.",
      challenge: {
        title: "Meet de heupkop",
        text: "Klik twee punten over het breedste deel van een heupkop. Vergelijk je meting daarna met een automatische bolfit.",
        win: "Gemeten. Handmatige metingen verschillen tussen mensen en tussen dagen; daarom test ik de betrouwbaarheid voordat ik een maat vertrouw."
      },
      evidence: [
        { k: "Promotie", t: "Klinische heupmaten automatisch berekend, met betrouwbaarheidstests: ICC, Bland–Altman, kleinste detecteerbare verandering", s: "TU Delft en Erasmus MC" },
        { k: "Project", t: "Onderdeel van HIPSTAR, een ERC Advanced Grant over heupdysplasie en artrose" },
        { k: "Industrie", t: "Modellen voor biologische leeftijd en botleeftijd uit DEXA" },
        { k: "Begeleiding", t: "Medebegeleider van een masterstudent over het voorspellen van terugkerende longkanker met radiologische foundation models" }
      ],
      bring: [
        "Maten die clinici herkennen, automatisch berekend",
        "Betrouwbaarheidsstatistiek: ICC, Bland–Altman, meetfout",
        "Samenwerking met clinici in radiologie, orthopedie en huisartsgeneeskunde"
      ]
    },
    {
      id: "software", name: "Software", field: "Software en ML-engineering", fieldShort: "software en ML-engineering",
      short: "Train, comprimeer en serveer een model",
      inst: "ML-engineeringbank", hint: "alles op deze bank draait en wordt gemeten in je browser",
      hook: "Een model is maar een klein deel van een ML-systeem. Data, training, evaluatie, serving en monitoring: daar zit het meeste engineeringwerk.",
      does: "Ik schrijf het hele traject in code: training in PyTorch, evaluatie waarop je kunt vertrouwen, compressie voor snelheid, en services met tests, containers en monitoring. Deze bank is op dezelfde manier gebouwd: elk getal wordt live in je browser berekend.",
      challenge: {
        title: "Breng een model in productie",
        text: "Drie stappen. Train het spiraalmodel tot 90% testnauwkeurigheid. Comprimeer het tot 4 bits of minder en verlies hooguit 2 punten. Serveer 250 verzoeken per seconde op één worker, met 95% van de verzoeken onder 40 ms.",
        win: "In productie. Nauwkeurigheid, grootte en latentie zijn één afweging, en ik meet ze graag alle drie voordat ik kies."
      },
      evidence: [
        { k: "Gepubliceerd", s: "ELVM-workshop bij CVPR 2025" },
        { k: "Preprint" },
        { k: "Preprint" },
        { k: "Hackathon", t: "Federated learning over meerdere locaties met NVIDIA FLARE", s: "NVIDIA-hackathon, 2026" },
        { k: "Engineering", t: "Batch-inferentie over een publieke CT-collectie op een SLURM-cluster met meerdere GPU’s", s: "Promotie" },
        { k: "Deze site", t: "Geen framework, een geteste geometriebibliotheek en een agent in de browser; de testsuite draait op deze bank" }
      ],
      bring: [
        "ML met productie in het achterhoofd: modellen die binnen het latentie- en geheugenbudget passen",
        "Schone, geteste code: services, containers, CI en monitoring",
        "Van onderzoeksprototype naar een service die andere teams kunnen gebruiken"
      ]
    },
    {
      id: "agents", name: "Agents", field: "Taalmodellen en agents", fieldShort: "taalmodellen en agents",
      short: "Kijk in de labgids",
      inst: "Agent-inspecteur", hint: "typ een vraag en zie elke stap die de gids zet",
      hook: "Een taalmodel is zo goed als wat het ophaalt en de tools die het mag gebruiken.",
      does: "Ik bouw LLM-functies die gegrond blijven: retrieval over je eigen documenten, tools met duidelijke grenzen, gestructureerde extractie en evaluatiesets die regressies opvangen. De labgids op deze site is een klein, transparant voorbeeld dat je hier kunt inspecteren.",
      challenge: {
        title: "Test de gids",
        text: "Doe drie dingen: krijg een antwoord met bronnen, laat de gids een tool aanroepen, en vraag iets buiten mijn cv om te zien dat hij weigert in plaats van te gokken.",
        win: "Dat is het contract van een gegronde assistent: bronnen noemen, binnen grenzen handelen en zeggen wanneer hij het niet weet."
      },
      evidence: [
        { k: "Industrie", t: "LLM-pipeline die radiologieverslagen omzet in gestructureerde samenvattingen volgens vaste sjablonen" },
        { k: "In aanbouw", t: "Een kennisbank met retrieval en een MCP-toolserver voor agents, op AWS" },
        { k: "In aanbouw", t: "Documentextractie met een vision-language-model" },
        { k: "Deze site", t: "De labgids: BM25-retrieval, intentieregels en tools, draaiend in de browser" },
        { k: "Podcast", t: "ZorgAI-afleveringen over Segment Anything en over bouwen met AI-tools" }
      ],
      bring: [
        "Gegronde LLM-functies met retrieval en bronvermelding",
        "Agents met expliciete tools, grenzen en logs",
        "Evaluatiesets die de kwaliteit van antwoorden in de tijd volgen"
      ]
    }
  ],

  network: {
    inputs: [
      { id: "ee", t: "Elektrotechniek", s: "BSc · signalen, FPGA" },
      { id: "bme", t: "Biomedische technologie", s: "MSc · CT, deep learning" },
      { id: "covid", t: "COVID-19 CT-onderzoek", s: "Universiteit van Hongkong" },
      { id: "compress", t: "Modelcompressie", s: "Universiteit van Hongkong" },
      { id: "industry", t: "ML in de industrie", s: "Snowhill Science · LLM’s, DEXA" },
      { id: "phd", t: "Promotie in 3D-anatomie", s: "TU Delft · Erasmus MC" },
      { id: "teach", t: "Onderwijs en podcast", s: "ESB pre-course · ZorgAI" }
    ],
    hidden: [
      { id: "signals", t: "Signalen en fysica" },
      { id: "dl", t: "Deep learning" },
      { id: "medimg", t: "Medische beeldvorming" },
      { id: "geo", t: "3D-geometrie" },
      { id: "gen", t: "Generatieve modellen" },
      { id: "clin", t: "Klinisch meten" },
      { id: "eff", t: "Efficiënte modellen" },
      { id: "ops", t: "MLOps en cloud" },
      { id: "llm", t: "Taalmodellen" }
    ]
  },

  skills: [
    { id: "pytorch", ev: "Al mijn onderzoek sinds 2019" },
    { id: "monai", ev: "Onderzoekscode voor medische beeldvorming" },
    { id: "seg", name: "Segmentatie: 2D, 2,5D, 3D", ev: "PedVision, CovidCTNet, promotie" },
    { id: "sam", ev: "PedVision (gepubliceerd)" },
    { id: "ssl", ev: "JEPA-embeddings, promotie" },
    { id: "det", name: "Detectie en classificatie", ev: "Masterscriptie, CovidCTNet" },
    { id: "unc", name: "Onzekerheidsschatting", ev: "Groeimodellen die een bandbreedte geven" },
    { id: "lora", name: "LoRA en parameter-efficiënt finetunen", ev: "Gepland: project over het aanpassen van foundation models" },
    { id: "vtk", name: "VTK en PyVista", ev: "Mesh-pipelines, promotie" },
    { id: "mc", name: "Marching cubes en mesh-kwaliteitscontrole", ev: "Meshes uit grote MRI-cohorten" },
    { id: "corr", name: "Registratie en dense correspondence", ev: "Vormmodellen, promotie" },
    { id: "ssm", name: "Statistische vormmodellen", ev: "Vormatlas, promotie" },
    { id: "pc", name: "Puntenwolken: PointNet++, FoldingNet", ev: "Generatieve vormmodellen, promotie" },
    { id: "web3d", name: "WebGL en three.js", ev: "Deze website" },
    { id: "annot", name: "3D-annotatietools", ev: "Een 3D-annotatietool gebouwd" },
    { id: "vae", ev: "Vormcodes voor botten, promotie" },
    { id: "fm", ev: "Vormverandering in de tijd, promotie" },
    { id: "gan", name: "GAN’s", ev: "3D-GAN, Computers in Biology and Medicine 2022" },
    { id: "long", name: "Longitudinale modellen en tijdreeksen", ev: "Groei over herhaalde metingen, promotie" },
    { id: "phys", name: "Beeldvormingsfysica: CT, MRI, röntgen", ev: "ISMRM 2023, promotie" },
    { id: "dxa", name: "Röntgen- en DXA-simulatie", ev: "CT-naar-DXA-simulator, in ontwikkeling" },
    { id: "cohort", name: "Beelddata op cohortschaal", ev: "Grote MRI-cohorten, UK Biobank" },
    { id: "signal", name: "Signaalverwerking en FPGA", ev: "BSc elektrotechniek" },
    { id: "surg", name: "Chirurgische simulatie", ev: "Gepland: voorspelde vormen in simulatie" },
    { id: "meas", name: "Klinische maten uit 3D", ev: "Heupmaten, promotie" },
    { id: "stats", name: "Betrouwbaarheidsstatistiek: ICC, Bland–Altman", ev: "Maten testen, promotie" },
    { id: "dicom", name: "DICOM en NIfTI", ev: "Al mijn beeldvormingswerk" },
    { id: "fhir", name: "DICOMweb en FHIR", ev: "Project voor een ziekenhuisklare service" },
    { id: "reg", ev: "Documentatie voor het serviceproject" },
    { id: "ebrok", name: "eBROK-certificaat voor klinisch onderzoek", ev: "Gepland 2027" },
    { id: "python", ev: "Dagelijks" },
    { id: "tests", name: "Testen en CI", ev: "De geometrie-testsuite op deze site; CI in serviceprojecten" },
    { id: "git", name: "Git en code review", ev: "Alle projecten, op GitHub" },
    { id: "onnx", name: "ONNX en TensorRT", ev: "Modellen uitrollen" },
    { id: "distill", name: "Kennisdistillatie", ev: "CVPR-workshop 2025" },
    { id: "prune", name: "Pruning en low-rank-compressie", ev: "Beta-Rank, arXiv 2023" },
    { id: "ddp", name: "Training en inferentie op meerdere GPU’s: DDP, SLURM", ev: "Runs op een GPU-cluster, promotie" },
    { id: "fed", ev: "Hackathon 2026, FedZip" },
    { id: "js", name: "JavaScript, HTML en CSS", ev: "Deze website" },
    { id: "quant", name: "Kwantisatie (int8)", ev: "Project met AI-services" },
    { id: "docker", ev: "Serviceprojecten" },
    { id: "k8s", name: "Kubernetes en Helm", ev: "Project voor een ziekenhuisklare service" },
    { id: "api", name: "FastAPI en REST-services", ev: "Project voor een ziekenhuisklare service" },
    { id: "sysdes", name: "Servicedesign: wachtrijen, batching, schalen", ev: "Project voor een ziekenhuisklare service" },
    { id: "db", ev: "Service- en zoekprojecten" },
    { id: "mlops", name: "MLflow, DVC en monitoring", ev: "Serviceprojecten" },
    { id: "aws", ev: "AI-services op AWS" },
    { id: "ts", ev: "AI-services op AWS" },
    { id: "azure", ev: "Gepland: zoekplatform voor beelden" },
    { id: "tf", ev: "Gepland: zoekplatform voor beelden" },
    { id: "llm", name: "LLM-pipelines", ev: "Samenvattingen van radiologieverslagen, Snowhill Science" },
    { id: "ir", name: "Retrieval en ranking: BM25", ev: "De labgids op deze site" },
    { id: "rag", name: "RAG met embeddings en reranking", ev: "Kennisbank op AWS" },
    { id: "mcp", name: "Agents en toolservers: MCP", ev: "Toolserver op AWS" },
    { id: "vlm", name: "Documentextractie met vision-language-modellen", ev: "AI-services op AWS" },
    { id: "evals", name: "Evaluatiesets voor LLM’s", ev: "AI-services op AWS" }
  ],

  path: [
    { t: "Promovendus", p: "TU Delft en Erasmus MC", s: "Onderdeel van HIPSTAR, een ERC Advanced Grant over heupdysplasie en artrose. Segmentatie zonder annotaties, 3D-vorm, verandering in de tijd en botdichtheid.", g: ["3D-vorm", "Generatieve modellen", "Klinische maten", "Onderwijs en begeleiding"] },
    { t: "ML-engineer, deeltijd", p: "Snowhill Science, Hongkong (op afstand)", s: "Een prototype gebouwd van een LLM-pipeline die radiologieverslagen omzet in gestructureerde samenvattingen, en een botleeftijdmodel op DEXA-scans uit de UK Biobank.", g: ["LLM-pipelines", "Opleveren in de industrie", "DEXA"] },
    { t: "Onderzoeker en ML-engineer", p: "Universiteit van Hongkong", s: "Beta-Rank ontwikkeld, een low-rank-methode om neurale netwerken te prunen, en gewerkt aan modelcompressie.", g: ["Modelcompressie", "Pruning", "Efficiënte inferentie"] },
    { t: "Honorair onderzoeksmedewerker", p: "Universiteit van Hongkong (op afstand)", s: "CovidCTNet gebouwd, een open-source model voor COVID-19-diagnose op CT, gepubliceerd in npj Digital Medicine en in 2022 bekroond met een Best New Algorithm-prijs.", g: ["Open-source onderzoek", "Leren van weinig data", "Samenwerken op afstand"] },
    { t: "MSc Biomedische Technologie", p: "Amirkabir University of Technology, Teheran", s: "Scriptie over het detecteren van longkanker met een deep-learningmodel met twee paden. Mijn eerste deep-learningwerk op medische beelden.", g: ["Medische beeldvorming", "Deep learning", "CT"] },
    { t: "BSc Elektrotechniek", p: "Urmia University of Technology", s: "Digitale elektronica en FPGA-ontwerp op een Xilinx Spartan-6. Ik leerde denken in signalen, timing en de grenzen van hardware.", g: ["Signaalverwerking", "FPGA", "Denken in hardware"] }
  ],
  next: { t: "Volgende stap", p: "ML- of AI-scientist in 3D-computervisie en medische beeldvorming", s: "Ik zoek een team waar 3D-data, generatieve modellen en echte inzet in de praktijk samenkomen." },
  side: [
    { k: "Onderwijs", t: "Mededocent van de ESB 2025 pre-course over AI-gebaseerde vormrepresentatie; medebegeleider van een masterstudent aan de TU Delft." },
    { k: "Reviewer", t: "Reviewer voor Expert Systems with Applications, Neural Networks en IEEE TCSVT." },
    { k: "Prijs", t: "Best New Algorithm, Global Annual Achievement Awards for AI, 2022." },
    { k: "Podcast", t: "Presentator van ZorgAI, gesprekken over AI in de zorg." }
  ],

  questions: [
    { id: "q1", t: "Segmentatie zonder annotaties", q: "Kan een model dat op volwassenen is getraind de botten van kinderen segmenteren, zonder annotaties van kinderen?", st: "Gepubliceerd · in revisie" },
    { id: "q2", t: "Hoe anatomie verandert", q: "Waar, wanneer en hoe verandert de vorm van de heup terwijl kinderen groeien?", st: "Presentatie geaccepteerd" },
    { id: "q3", t: "Eén scan, veel toekomsten", q: "Welke vormen kan deze heup over een paar jaar hebben, op basis van één scan van vandaag?", st: "Bezig" },
    { id: "q4", t: "Vorm plus dichtheid", q: "Kan botdichtheid samen met 3D-vorm en tijd in één model, met routinematige scans?", st: "Verkenning" },
    { id: "q5", t: "Kleine, snelle modellen", q: "Hoe klein kan een 3D-segmentatiemodel worden voordat het verliest wat ertoe doet?", st: "Gepubliceerd" },
    { id: "q6", t: "Een service die drift opmerkt", q: "Kan een AI-service in het ziekenhuis zijn eigen invoer bewaken en waarschuwen voordat de voorspellingen afdrijven?", st: "In aanbouw" },
    { id: "q7", t: "Antwoorden met bronnen", q: "Hoe laat een assistent zien waar zijn antwoord vandaan komt, en weet hij wanneer hij beter niet kan antwoorden?", st: "In aanbouw" }
  ],

  building: {
    now: [
      { id: "hipai", t: "Ziekenhuisklare beeld-AI", d: "Een segmentatiemodel als service: scans komen binnen vanaf een beeldserver van het ziekenhuis, resultaten gaan terug als standaard medische bestanden, met monitoring en documentatie voor medische hulpmiddelen.",
        steps: [{ id: "s1", t: "Inferentie-API" }, { id: "s2", t: "Studies ophalen via DICOMweb" }, { id: "s3", t: "DICOM SEG en FHIR-verslagen teruggeven" }, { id: "s4", t: "Uitrollen op Kubernetes met Helm" }, { id: "s5", t: "Driftmonitoring en meldingen" }, { id: "s6", t: "Documentatie volgens IEC 62304" }] },
      { id: "aws", t: "Herbruikbare AI-services op AWS", d: "Een kennisbank met retrieval, een toolserver voor agents, documentextractie met een vision-language-model en kleine beeldclassificatiemodellen die goedkoop draaien.",
        steps: [{ id: "s1", t: "Kennisbank met retrieval (RAG)" }, { id: "s2", t: "MCP-toolserver voor agents" }, { id: "s3", t: "Documentextractie" }, { id: "s4", t: "int8-classificatiemodellen op Lambda" }, { id: "s5", t: "Tests en CI" }] }
    ],
    next: [
      { id: "azure", t: "Zoekplatform voor beelden op Azure", d: "Een pipeline van ruwe bestanden naar een database, en zoeken op gelijkenis in medische beelden waarin twee zoekmachines worden vergeleken.",
        steps: [{ id: "s1", t: "Ruwe bestanden naar Parquet naar PostgreSQL" }, { id: "s2", t: "Zoeken op gelijkenis, twee engines vergeleken" }, { id: "s3", t: "Beveiligde API met inloggen" }, { id: "s4", t: "Infrastructuur in Terraform" }] },
      { id: "fmadapt", t: "Foundation models aanpassen bij domeinverschuiving", d: "Zero-shot, LoRA en self-supervised aanpassing van een medisch foundation model, van scans van volwassenen naar scans van kinderen.",
        steps: [{ id: "s1", t: "Zero-shot-baseline" }, { id: "s2", t: "Finetunen met LoRA" }, { id: "s3", t: "Self-supervised pretraining" }, { id: "s4", t: "Onzekerheid die fouten signaleert" }] }
    ],
    certs: [
      { id: "cloudcert", when: "Gepland 2027" },
      { id: "ebrok", t: "eBROK, het Nederlandse certificaat voor regelgeving bij klinisch onderzoek", when: "Gepland 2027" }
    ],
    done: [
      { id: "fed", t: "Hackathon federated learning", d: "Federated training gebouwd (FedAvg met NVIDIA FLARE) om scores voor executieve functies te voorspellen uit MRI- en fenotypedata.", when: "September 2026" }
    ]
  },

  papers: [
    { st: "Gepubliceerd" }, { st: "In revisie", note: "Alleen de onderzoeksvraag tot publicatie" }, { st: "Mondelinge presentatie" }, { st: "Gepubliceerd" },
    { st: "Abstract" }, { st: "Preprint" }, { st: "Gepubliceerd" }, { st: "Gepubliceerd", note: "Gedeeld eerste auteur" }, { st: "Preprint" },
    { st: "Gepubliceerd" }, { st: "Gepubliceerd" }
  ],
  topics: { seg: "Segmentatie", shape: "3D-vorm", eff: "Efficiënte modellen", img: "Beeldvormingsfysica", other: "Overig" },

  podcast: {
    blurb: "Gesprekken over AI in de zorg.",
    episodes: ["Introductie", "Segment Anything (SAM), deel 1 van 3", "Segment Anything (SAM), deel 2 van 3", "Segment Anything (SAM), deel 3 van 3", "ZorgAI-Code: deep learning zonder code, met Cursor"]
  }
};
