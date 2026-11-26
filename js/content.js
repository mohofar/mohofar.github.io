/* Everything the site says, in English. Dutch lives in content_nl.js (same structure, matched by id or position).
   Skill status: "use" = used in published or delivered work · "building" = building now · "next" = planned.
   Building steps: set done: true as you finish each one; the progress bars update themselves. */
window.SITE = {
  name: "Morteza Homayounfar",
  short: "MH",
  role: "Machine learning for 3D medical imaging",
  tagline: "I teach machines to read <em>anatomy in 3D</em>: to segment it, model how it changes, and simulate how it looks.",
  about: "I started in electrical engineering, designing digital circuits on FPGAs, moved into biomedical engineering, and have worked on medical imaging AI since: in Tehran, in Hong Kong, and now in the Netherlands, where I am finishing a PhD at TU Delft and Erasmus MC on 3D models of the growing hip.",
  now: "Final-year PhD at TU Delft and Erasmus MC, part of HIPSTAR, an ERC Advanced Grant on hip dysplasia and osteoarthritis. Finishing in 2027.",
  open: "Open to conversations about ML roles in 3D vision and medical imaging.",
  based: "Based in the Netherlands.",
  languages: "English (fluent), Dutch (learning), Persian.",
  email: "",   // add your address here to show it on the contact page
  links: {
    linkedin: "https://www.linkedin.com/in/morteza-homayounfar-mohofar",
    scholar: "https://scholar.google.co.uk/citations?user=JLIBa2AAAAAJ&hl=en",
    github: "https://github.com/mohofar",
    spotify: "https://creators.spotify.com/pod/profile/mohomayounfar/"
  },
  data: {
    citation: "Jordan P. et al. (2021). Pediatric Chest/Abdomen/Pelvic CT Exams with Expert Organ Contours (Pediatric-CT-SEG), Version 2 [Data set]. The Cancer Imaging Archive.",
    doi: "https://doi.org/10.7937/TCIA.X0H0-1706",
    note: "Meshes of the femur and pelvis were made from the expert contours of four children (ages 1, 8, 12 and 16) and simplified for the web. CC BY 4.0."
  },

  routes: [
    {
      id: "vision", n: "01", name: "Vision", field: "Computer vision", fieldShort: "computer vision",
      short: "Slice a CT hip in three planes",
      inst: "Tri-planar slicer", hint: "drag to turn · scroll to zoom · move the planes in the notes",
      hook: "Labels are the bottleneck of medical imaging. Every new anatomy, age group or scanner can mean weeks of manual outlining.",
      does: "I build segmentation that needs few or no manual labels: foundation models such as SAM and SAM2, prompted automatically, and 2.5D methods that carry strong 2D models into 3D scans.",
      challenge: {
        title: "Find the hip joint",
        text: "Move the axial plane until both femoral heads sit inside the slice. Then click any shape in a slice to ask what it is.",
        win: "Both heads found. Finding a structure first and then following it through the volume is the idea behind my segmentation pipelines."
      },
      evidence: [
        { k: "Published", t: "PedVision: annotation-free bone segmentation in hand X-rays using foundation models", s: "Biomedical Signal Processing and Control, 2026" },
        { k: "In revision", t: "Adult-to-child bone segmentation for MRI and CT, with no child labels", s: "Medical Image Analysis" },
        { k: "Published", t: "CovidCTNet: open-source deep learning for COVID-19 diagnosis from CT", s: "npj Digital Medicine, 2021 · equal first author" },
        { k: "Published", t: "3D GAN and contrastive learning for COVID-19 CT segmentation", s: "Computers in Biology and Medicine, 2022" },
        { k: "Award", t: "Best New Algorithm, Global Annual Achievement Awards for AI", s: "2022, for CovidCTNet" }
      ],
      bring: [
        "Segmentation that works when labelled data is scarce",
        "Foundation-model adaptation for medical images: SAM, SAM2 and self-supervised learning",
        "2D, 2.5D and 3D strategies for CT and MRI, chosen for the data you actually have"
      ]
    },
    {
      id: "meshes", n: "02", name: "Meshes", field: "3D and meshes", fieldShort: "3D and meshes",
      short: "Simplify, smooth and inspect a mesh",
      inst: "Mesh workbench", hint: "drag to turn · scroll to zoom · red edges are where the CT scan ended",
      hook: "A segmentation is only half the job. Turning voxels into clean surfaces that can be compared point by point is where many 3D pipelines break.",
      does: "I turn large collections of scans into meshes and shape models: marching cubes, automatic quality checks, smoothing, simplification and dense correspondence.",
      challenge: {
        title: "Make it light",
        text: "Simplify the hip to a quarter of its triangles while the average surface error stays under 0.7 mm. Watch what smoothing does to the error.",
        win: "Light and faithful. Measuring the error, instead of trusting the picture, is how I keep mesh pipelines honest at scale."
      },
      evidence: [
        { k: "PhD", t: "Mesh and shape-model pipelines for large paediatric MRI cohorts, with automatic quality checks", s: "TU Delft and Erasmus MC" },
        { k: "Tool", t: "A 3D annotation tool for reviewing and fixing bone segmentations", s: "Built during the PhD" },
        { k: "Teaching", t: "Co-taught the pre-course on AI-based shape representation", s: "European Society of Biomechanics, ESB 2025" },
        { k: "Talk", t: "Oral talk on 3D hip development in children", s: "CLINICCAI at MICCAI 2026" }
      ],
      bring: [
        "Mesh pipelines that hold up on thousands of scans",
        "Dense correspondence and statistical shape models",
        "VTK, PyVista and 3D quality control that catches problems early"
      ]
    },
    {
      id: "generative", n: "03", name: "Generative", field: "Generative 3D", fieldShort: "generative 3D",
      short: "Guess an age, then morph one hip into the next",
      inst: "Shape space", hint: "drag to turn · scroll to zoom · each dot is a point on the bone surface",
      hook: "Anatomy is a distribution. Every bone varies from person to person, and it keeps changing as we grow.",
      does: "I build generative models of 3D anatomy: shape models, variational autoencoders over meshes and point clouds, and flow matching that moves a shape through time and returns a range of outcomes.",
      challenge: {
        title: "Guess the age",
        text: "Each hip is shown at the same size, so only its shape remains. Guess the age of three hips. Two within three years wins.",
        win: "Shape alone carries age. Generative models learn this kind of signal, and they can run it forward in time."
      },
      evidence: [
        { k: "Accepted talk", t: "3D hip development in children", s: "CLINICCAI at MICCAI 2026, oral" },
        { k: "In progress", t: "Generative models of how one person’s hip changes over time", s: "PhD, ERC HIPSTAR" },
        { k: "Exploring", t: "Self-supervised (JEPA) embeddings for 3D geometry", s: "PhD" },
        { k: "Published", t: "3D GAN for CT segmentation", s: "Computers in Biology and Medicine, 2022" }
      ],
      bring: [
        "Generative models for 3D data: VAEs, flow matching, point clouds",
        "Models that return a range of outcomes and say how sure they are",
        "Longitudinal thinking: modelling change over time"
      ]
    },
    {
      id: "simulation", n: "04", name: "Simulation", field: "Simulation", fieldShort: "simulation",
      short: "Turn the bone, watch the X-ray form",
      inst: "Simulated radiograph", hint: "drag to turn the bone · the image is recomputed every frame · hover to read a ray",
      hook: "Clinics still read 2D projections. Connecting 3D models to the 2D images doctors use is what makes 3D research usable.",
      does: "I simulate images from 3D anatomy: radiographs and DXA-like projections, to study positioning, bone density and what a 2D image can and cannot show.",
      challenge: {
        title: "Line it up",
        text: "The patient is rotated. Turn the bone until the pelvis faces the beam, a true front view within 3°. Then hover over the image to read the bone path of any ray.",
        win: "Aligned. Positioning changes what a radiograph shows, and simulation lets me measure by how much."
      },
      evidence: [
        { k: "In development", t: "CT-to-DXA simulator, a base for adding bone density to 3D shape", s: "PhD" },
        { k: "Published", t: "Motion estimation in k-space for polar fMRI", s: "ISMRM 2023" },
        { k: "Industry", t: "Bone-age prediction from DEXA scans (UK Biobank)", s: "Snowhill Science, 2022–2023" },
        { k: "Foundation", t: "Electrical engineering: signals, digital electronics, FPGA design", s: "BSc, 2011–2016" }
      ],
      bring: [
        "Physics-aware imaging: CT, MRI k-space, X-ray and DXA",
        "Synthetic images for training and validating models",
        "Links between 3D models and the 2D images clinics use"
      ]
    },
    {
      id: "biomedical", n: "05", name: "Biomedical", field: "Biomedical engineering", fieldShort: "biomedical engineering",
      short: "Measure the hip with calipers",
      inst: "Measuring bench", hint: "drag to turn · scroll to zoom · click the bone to place points",
      hook: "A measurement is only useful if it is reliable, and you can show that it is.",
      does: "I turn 3D bones into clinical measures, such as head size, neck geometry, socket depth and angles, and test their reliability before anyone builds on them.",
      challenge: {
        title: "Measure the femoral head",
        text: "Click two points across the widest part of a femoral head. Then compare your measurement with an automatic sphere fit.",
        win: "Measured. Hand measurements vary between people and between days, which is why I test reliability before trusting a measure."
      },
      evidence: [
        { k: "PhD", t: "Clinical hip measures computed automatically, with reliability testing: ICC, Bland–Altman, smallest detectable change", s: "TU Delft and Erasmus MC" },
        { k: "Project", t: "Part of HIPSTAR, an ERC Advanced Grant on hip dysplasia and osteoarthritis", s: "2023–2027" },
        { k: "Industry", t: "Biological-age and bone-age models from DEXA", s: "Snowhill Science" },
        { k: "Supervision", t: "Co-supervised an MSc student on lung-cancer recurrence prediction with radiology foundation models", s: "TU Delft" }
      ],
      bring: [
        "Measures clinicians recognise, computed automatically",
        "Reliability statistics: ICC, Bland–Altman, measurement error",
        "Work with clinicians in radiology, orthopaedics and general practice"
      ]
    },
    {
      id: "software", n: "06", name: "Software", field: "Software and ML engineering", fieldShort: "software and ML engineering",
      short: "Train, compress and serve a model",
      inst: "ML engineering bench", hint: "everything on this bench runs and is measured in your browser",
      hook: "A model is a small part of an ML system. Data, training, evaluation, serving and monitoring are where most of the engineering lives.",
      does: "I write the whole path in code: training in PyTorch, evaluation I can trust, compression for speed, and services with tests, containers and monitoring. This bench is built the same way: every number on it is computed live in your browser.",
      challenge: {
        title: "Ship a model",
        text: "Three steps. Train the spiral model to 90% test accuracy. Compress it to 4 bits or fewer while losing at most 2 points. Serve 250 requests per second on one worker with 95% of requests under 40 ms.",
        win: "Shipped. Accuracy, size and latency are one trade-off, and I like to measure all three before choosing."
      },
      evidence: [
        { k: "Published", t: "Efficient knowledge distillation for 3D image segmentation via a sequence of biased student models", s: "ELVM workshop at CVPR 2025" },
        { k: "Preprint", t: "Beta-Rank: low-rank pruning of neural networks", s: "arXiv, 2023" },
        { k: "Preprint", t: "FedZip: compression for communication-efficient federated learning", s: "arXiv, 2021" },
        { k: "Hackathon", t: "Federated learning across sites with NVIDIA FLARE", s: "NVIDIA hackathon, 2026" },
        { k: "Engineering", t: "Batch inference over a public CT collection on a multi-GPU SLURM cluster", s: "PhD" },
        { k: "This site", t: "No framework, a tested geometry library and an in-browser agent; the test suite runs on this bench", s: "2026" }
      ],
      bring: [
        "Production-minded ML: models that fit the latency and memory budget",
        "Clean, tested code: services, containers, CI and monitoring",
        "From research prototype to a service other teams can use"
      ]
    },
    {
      id: "agents", n: "07", name: "Agents", field: "LLMs and agents", fieldShort: "LLMs and agents",
      short: "Look inside the lab guide",
      inst: "Agent inspector", hint: "type a question and watch each step the guide takes",
      hook: "A language model is only as good as what it retrieves and the tools it is allowed to use.",
      does: "I build LLM features that stay grounded: retrieval over your own documents, tools with clear limits, structured extraction, and evaluation sets that catch regressions. The lab guide on this site is a small, transparent example you can inspect here.",
      challenge: {
        title: "Test the guide",
        text: "Do three things: get an answer with sources, make the guide call a tool, and ask something outside my CV to see it decline instead of guessing.",
        win: "That is the contract of a grounded assistant: cite its sources, act within limits, and say when it does not know."
      },
      evidence: [
        { k: "Industry", t: "LLM pipeline that turns radiology reports into structured summaries against defined templates", s: "Snowhill Science, 2022–2023" },
        { k: "Building", t: "A knowledge base with retrieval and an MCP tool server for agents, on AWS", s: "2026–2027" },
        { k: "Building", t: "Document extraction with a vision-language model", s: "2026–2027" },
        { k: "This site", t: "The lab guide: BM25 retrieval, intent rules and tools, running in the browser", s: "2026" },
        { k: "Podcast", t: "ZorgAI episodes on Segment Anything and on building with AI tools", s: "ZorgAI" }
      ],
      bring: [
        "Grounded LLM features with retrieval and citations",
        "Agents with explicit tools, limits and logs",
        "Evaluation sets that track answer quality over time"
      ]
    }
  ],

  /* The network on the home page: experiences (inputs) feed skills (hidden), skills feed the rooms, rooms feed the output. */
  network: {
    inputs: [
      { id: "ee", t: "Electrical engineering", s: "BSc · signals, FPGA", to: ["signals", "dl"] },
      { id: "bme", t: "Biomedical engineering", s: "MSc · CT, deep learning", to: ["dl", "medimg"] },
      { id: "covid", t: "COVID-19 CT research", s: "University of Hong Kong", to: ["dl", "medimg", "eff"] },
      { id: "compress", t: "Model compression", s: "University of Hong Kong", to: ["eff", "dl"] },
      { id: "industry", t: "Industry ML", s: "Snowhill Science · LLMs, DEXA", to: ["llm", "medimg", "ops"] },
      { id: "phd", t: "PhD in 3D anatomy", s: "TU Delft · Erasmus MC", to: ["medimg", "geo", "gen", "clin", "dl"] },
      { id: "teach", t: "Teaching and podcast", s: "ESB pre-course · ZorgAI", to: ["out"] }
    ],
    hidden: [
      { id: "signals", t: "Signals and physics", to: ["simulation"] },
      { id: "dl", t: "Deep learning", to: ["vision", "generative", "software"] },
      { id: "medimg", t: "Medical imaging", to: ["vision", "simulation", "biomedical"] },
      { id: "geo", t: "3D geometry", to: ["meshes", "generative", "biomedical"] },
      { id: "gen", t: "Generative models", to: ["generative"] },
      { id: "clin", t: "Clinical measurement", to: ["biomedical"] },
      { id: "eff", t: "Efficient models", to: ["software", "vision"] },
      { id: "ops", t: "MLOps and cloud", to: ["software", "agents"], grow: true },
      { id: "llm", t: "Language models", to: ["agents"] }
    ]
  },

  skills: [
    { id: "pytorch", name: "PyTorch", route: "vision", status: "use", ev: "All research since 2019", syn: ["pytorch", "torch"] },
    { id: "monai", name: "MONAI", route: "vision", status: "use", ev: "Medical imaging research code", syn: ["monai"] },
    { id: "seg", name: "Segmentation: 2D, 2.5D, 3D", route: "vision", status: "use", ev: "PedVision, CovidCTNet, PhD", syn: ["segmentation", "semantic segmentation", "instance segmentation", "u-net", "unet", "nnu-net", "nnunet", "segmentatie", "beeldsegmentatie"] },
    { id: "sam", name: "Foundation models: SAM, SAM2", route: "vision", status: "use", ev: "PedVision (published)", syn: ["sam", "sam2", "segment anything", "foundation model", "foundation models", "vision transformer", "vit", "transformer", "transformers"] },
    { id: "ssl", name: "Self-supervised learning", route: "vision", status: "use", ev: "JEPA embeddings, PhD", syn: ["self-supervised", "self supervised", "ssl", "contrastive", "jepa", "representation learning"] },
    { id: "det", name: "Detection and classification", route: "vision", status: "use", ev: "MSc thesis, CovidCTNet", syn: ["detection", "classification", "object detection", "cnn", "cnns", "convolutional", "computer vision", "image analysis", "deep learning", "beeldverwerking", "beeldanalyse", "classificatie", "detectie", "computervisie"] },
    { id: "unc", name: "Uncertainty estimation", route: "vision", status: "use", ev: "Growth models that return a range", syn: ["uncertainty", "probabilistic", "bayesian", "calibration", "onzekerheid"] },
    { id: "lora", name: "LoRA and parameter-efficient fine-tuning", route: "vision", status: "next", ev: "Planned: foundation-model adaptation project", syn: ["lora", "peft", "fine-tuning", "fine tuning", "finetuning", "finetunen", "adapter", "adapters"] },

    { id: "vtk", name: "VTK and PyVista", route: "meshes", status: "use", ev: "Mesh pipelines, PhD", syn: ["vtk", "pyvista", "mesh processing", "meshes", "mesh", "geometry processing", "computational geometry"] },
    { id: "mc", name: "Marching cubes and mesh QC", route: "meshes", status: "use", ev: "Meshes from large MRI cohorts", syn: ["marching cubes", "surface reconstruction", "quality control", "kwaliteitscontrole"] },
    { id: "corr", name: "Registration and dense correspondence", route: "meshes", status: "use", ev: "Shape models, PhD", syn: ["registration", "correspondence", "alignment", "icp", "procrustes", "registratie"] },
    { id: "ssm", name: "Statistical shape models", route: "meshes", status: "use", ev: "Shape atlas, PhD", syn: ["statistical shape", "shape model", "shape models", "ssm", "pca", "shape analysis", "vormmodellen", "vormanalyse"] },
    { id: "pc", name: "Point clouds: PointNet++, FoldingNet", route: "meshes", status: "use", ev: "Generative shape models, PhD", syn: ["point cloud", "point clouds", "pointnet", "foldingnet", "3d deep learning", "3d vision", "3d computer vision", "3d", "puntenwolk", "puntenwolken"] },
    { id: "web3d", name: "WebGL and three.js", route: "meshes", status: "use", ev: "This website", syn: ["webgl", "three.js", "threejs", "web 3d", "visualisation", "visualization", "visualisatie"] },
    { id: "annot", name: "3D annotation tools", route: "meshes", status: "use", ev: "Built a 3D annotation tool", syn: ["annotation", "labelling", "labeling", "annotation tool", "annotatie"] },

    { id: "vae", name: "Variational autoencoders", route: "generative", status: "use", ev: "Shape codes for bones, PhD", syn: ["vae", "vaes", "variational autoencoder", "autoencoder", "latent space"] },
    { id: "fm", name: "Flow matching", route: "generative", status: "use", ev: "Shape change over time, PhD", syn: ["flow matching", "normalizing flow", "normalising flow", "generative model", "generative models", "generative ai", "genai", "generatieve ai", "generatieve modellen"] },
    { id: "gan", name: "GANs", route: "generative", status: "use", ev: "3D GAN, Computers in Biology and Medicine 2022", syn: ["gan", "gans", "generative adversarial"] },
    { id: "long", name: "Longitudinal and time-series modelling", route: "generative", status: "use", ev: "Growth over repeated visits, PhD", syn: ["longitudinal", "time series", "time-series", "temporal", "forecasting", "tijdreeksen", "voorspellen"] },

    { id: "phys", name: "Imaging physics: CT, MRI, X-ray", route: "simulation", status: "use", ev: "ISMRM 2023, PhD", syn: ["physics", "mri", "ct", "x-ray", "xray", "k-space", "image reconstruction", "medical imaging", "medische beeldvorming", "röntgen", "beeldvorming"] },
    { id: "dxa", name: "Radiograph and DXA simulation", route: "simulation", status: "building", ev: "CT-to-DXA simulator, in development", syn: ["dxa", "dexa", "drr", "radiograph", "radiographs", "simulation", "synthetic data", "simulatie", "synthetische data"] },
    { id: "cohort", name: "Imaging data at cohort scale", route: "simulation", status: "use", ev: "Large MRI cohorts, UK Biobank", syn: ["cohort", "biobank", "uk biobank", "population study", "large-scale data", "cohortstudie"] },
    { id: "signal", name: "Signal processing and FPGA", route: "simulation", status: "use", ev: "BSc electrical engineering", syn: ["signal processing", "fpga", "verilog", "vhdl", "embedded", "hardware", "signaalverwerking"] },
    { id: "surg", name: "Surgical simulation", route: "simulation", status: "next", ev: "Planned: predicted shapes in simulation", syn: ["surgical", "surgery", "surgical planning", "chirurgie"] },

    { id: "meas", name: "Clinical measures from 3D", route: "biomedical", status: "use", ev: "Hip measures, PhD", syn: ["clinical", "measurement", "measurements", "biomarker", "biomarkers", "morphology", "anatomy", "klinisch", "klinische", "metingen", "anatomie"] },
    { id: "stats", name: "Reliability statistics: ICC, Bland–Altman", route: "biomedical", status: "use", ev: "Measure testing, PhD", syn: ["statistics", "icc", "bland-altman", "reliability", "validation", "biostatistics", "statistiek", "betrouwbaarheid", "validatie"] },
    { id: "dicom", name: "DICOM and NIfTI", route: "biomedical", status: "use", ev: "All imaging work", syn: ["dicom", "nifti", "pacs", "radiology", "radiologie"] },
    { id: "fhir", name: "DICOMweb and FHIR", route: "biomedical", status: "building", ev: "Hospital-ready service project", syn: ["fhir", "dicomweb", "hl7", "interoperability", "orthanc", "interoperabiliteit"] },
    { id: "reg", name: "MDR, IEC 62304, ISO 14971", route: "biomedical", status: "building", ev: "Documents for the service project", syn: ["mdr", "iec 62304", "62304", "iso 14971", "14971", "regulatory", "medical device", "samd", "ai act", "gdpr", "avg", "quality management", "medisch hulpmiddel", "regelgeving", "kwaliteitsmanagement"] },
    { id: "ebrok", name: "eBROK clinical research certificate", route: "biomedical", status: "next", ev: "Planned 2027", syn: ["ebrok", "gcp", "good clinical practice", "clinical research", "clinical trials", "klinisch onderzoek"] },

    { id: "python", name: "Python, NumPy, SciPy", route: "software", status: "use", ev: "Daily", syn: ["python", "numpy", "scipy", "pandas", "scikit-learn", "sklearn"] },
    { id: "tests", name: "Testing and CI", route: "software", status: "use", ev: "The geometry test suite on this site; CI in service projects", syn: ["testing", "unit tests", "unit testing", "pytest", "continuous integration", "test-driven", "tdd", "testen", "testautomatisering"] },
    { id: "git", name: "Git and code review", route: "software", status: "use", ev: "All projects, on GitHub", syn: ["git", "github", "gitlab", "version control", "code review", "versiebeheer"] },
    { id: "onnx", name: "ONNX and TensorRT", route: "software", status: "use", ev: "Model deployment", syn: ["onnx", "tensorrt", "inference optimization", "inference optimisation", "latency", "edge devices", "edge ai", "deployment", "model deployment"] },
    { id: "distill", name: "Knowledge distillation", route: "software", status: "use", ev: "CVPR workshop 2025", syn: ["distillation", "knowledge distillation", "teacher-student", "kennisdistillatie"] },
    { id: "prune", name: "Pruning and low-rank compression", route: "software", status: "use", ev: "Beta-Rank, arXiv 2023", syn: ["pruning", "compression", "low-rank", "model compression", "sparsity", "efficient models", "efficiency", "compressie"] },
    { id: "ddp", name: "Multi-GPU training and inference: DDP, SLURM", route: "software", status: "use", ev: "GPU cluster runs, PhD", syn: ["ddp", "distributed training", "multi-gpu", "gpu", "gpus", "slurm", "hpc", "cuda", "cluster"] },
    { id: "fed", name: "Federated learning: NVIDIA FLARE", route: "software", status: "use", ev: "Hackathon 2026, FedZip", syn: ["federated", "federated learning", "flare", "privacy-preserving", "gefedereerd leren"] },
    { id: "js", name: "JavaScript, HTML and CSS", route: "software", status: "use", ev: "This website", syn: ["javascript", "html", "css", "frontend", "front-end", "web development", "webontwikkeling"] },
    { id: "quant", name: "Quantisation (int8)", route: "software", status: "building", ev: "AI services project", syn: ["quantization", "quantisation", "int8", "fp16", "kwantisatie"] },
    { id: "docker", name: "Docker", route: "software", status: "building", ev: "Service projects", syn: ["docker", "container", "containers", "containerization", "containerisation"] },
    { id: "k8s", name: "Kubernetes and Helm", route: "software", status: "building", ev: "Hospital-ready service project", syn: ["kubernetes", "k8s", "helm", "orchestration"] },
    { id: "api", name: "FastAPI and REST services", route: "software", status: "building", ev: "Hospital-ready service project", syn: ["fastapi", "rest api", "restful", "api", "apis", "backend", "microservice", "microservices", "flask"] },
    { id: "sysdes", name: "Service design: queues, batching, scaling", route: "software", status: "building", ev: "Hospital-ready service project", syn: ["system design", "queue", "queues", "batching", "scalability", "scaling", "load balancing", "distributed systems", "schaalbaarheid", "wachtrij"] },
    { id: "db", name: "PostgreSQL, pgvector, Redis", route: "software", status: "building", ev: "Service and search projects", syn: ["postgresql", "postgres", "sql", "pgvector", "redis", "database", "databases"] },
    { id: "mlops", name: "MLflow, DVC and monitoring", route: "software", status: "building", ev: "Service projects", syn: ["mlops", "mlflow", "dvc", "monitoring", "prometheus", "grafana", "drift", "ci/cd", "github actions", "observability"] },
    { id: "aws", name: "AWS: Lambda, Bedrock, CDK", route: "software", status: "building", ev: "AI services on AWS", syn: ["aws", "amazon web services", "lambda", "bedrock", "sagemaker", "s3", "cdk", "cloud"] },
    { id: "ts", name: "TypeScript", route: "software", status: "building", ev: "AI services on AWS", syn: ["typescript", "node.js", "nodejs"] },
    { id: "azure", name: "Azure: Container Apps, AI Search", route: "software", status: "next", ev: "Planned: image search platform", syn: ["azure", "microsoft azure"] },
    { id: "tf", name: "Terraform", route: "software", status: "next", ev: "Planned: image search platform", syn: ["terraform", "infrastructure as code", "iac"] },

    { id: "llm", name: "LLM pipelines", route: "agents", status: "use", ev: "Radiology report summaries, Snowhill Science", syn: ["llm", "llms", "large language model", "large language models", "openai", "gpt", "prompting", "prompt engineering", "taalmodel", "taalmodellen"] },
    { id: "ir", name: "Retrieval and ranking: BM25", route: "agents", status: "use", ev: "The lab guide on this site", syn: ["bm25", "information retrieval", "search", "ranking", "retrieval", "zoeken", "zoekmachine"] },
    { id: "rag", name: "RAG with embeddings and reranking", route: "agents", status: "building", ev: "Knowledge base on AWS", syn: ["rag", "retrieval-augmented", "retrieval augmented", "embeddings", "vector database", "vector search", "reranking", "langchain"] },
    { id: "mcp", name: "Agents and tool servers: MCP", route: "agents", status: "building", ev: "Tool server on AWS", syn: ["agent", "agents", "agentic", "mcp", "tool use", "function calling"] },
    { id: "vlm", name: "Vision-language document extraction", route: "agents", status: "building", ev: "AI services on AWS", syn: ["vision-language", "vlm", "vlms", "document extraction", "ocr", "multimodal", "multimodale"] },
    { id: "evals", name: "LLM evaluation sets", route: "agents", status: "building", ev: "AI services on AWS", syn: ["evals", "llm evaluation", "eval set", "evaluation sets"] }
  ],

  /* Words a job ad may contain that are not on the skill list; the matcher reports them honestly as gaps. */
  gapTerms: ["java", "scala", "c++", "c#", "rust", "golang", "tensorflow", "keras", "jax", "spark", "hadoop", "tableau", "power bi",
    "recommender", "recommendation systems", "nlp", "speech", "audio", "reinforcement learning", "robotics", "slam", "autonomous driving",
    "lidar", "ros", "unity", "unreal", "opengl", "blender", "cad", "finite element", "fea", "diffusion", "react", "kotlin", "swift"],

  path: [
    { y: "2023–2027", t: "PhD researcher", p: "TU Delft and Erasmus MC", s: "Part of HIPSTAR, an ERC Advanced Grant on hip dysplasia and osteoarthritis. Segmentation without labels, 3D shape, change over time and bone density.", g: ["3D shape", "Generative models", "Clinical measures", "Teaching and supervision"] },
    { y: "2022–2023", t: "ML engineer, part-time", p: "Snowhill Science, Hong Kong (remote)", s: "Prototyped an LLM pipeline that turns radiology reports into structured summaries, and a bone-age model on UK Biobank DEXA scans.", g: ["LLM pipelines", "Industry delivery", "DEXA"] },
    { y: "2021–2023", t: "Research and ML engineer", p: "University of Hong Kong", s: "Developed Beta-Rank, a low-rank method for pruning neural networks, and worked on model compression.", g: ["Model compression", "Pruning", "Efficient inference"] },
    { y: "2019–2021", t: "Honorary research associate", p: "University of Hong Kong (remote)", s: "Built CovidCTNet, an open-source model for COVID-19 diagnosis from CT, published in npj Digital Medicine and given a Best New Algorithm award in 2022.", g: ["Open-source research", "Learning from small data", "Remote collaboration"] },
    { y: "2016–2019", t: "MSc Biomedical Engineering", p: "Amirkabir University of Technology, Tehran", s: "Thesis on lung cancer detection with a dual-path deep learning model. My first deep learning work on medical images.", g: ["Medical imaging", "Deep learning", "CT"] },
    { y: "2011–2016", t: "BSc Electrical Engineering", p: "Urmia University of Technology", s: "Digital electronics and FPGA design on Xilinx Spartan-6. I learned to think in signals, timing and hardware limits.", g: ["Signal processing", "FPGA", "Hardware thinking"] }
  ],
  next: { y: "2027 →", t: "Next", p: "ML or AI scientist in 3D vision and medical imaging", s: "Looking for a team where 3D data, generative models and real deployment meet." },
  side: [
    { k: "Teaching", t: "Co-taught the ESB 2025 pre-course on AI-based shape representation; co-supervised an MSc student at TU Delft." },
    { k: "Service", t: "Peer reviewer for Expert Systems with Applications, Neural Networks and IEEE TCSVT." },
    { k: "Award", t: "Best New Algorithm, Global Annual Achievement Awards for AI, 2022." },
    { k: "Podcast", t: "Host of ZorgAI, conversations about AI in health care." }
  ],

  questions: [
    { id: "q1", g: "adapt", t: "Segmentation without labels", q: "Can a model trained on adults segment children’s bones, with no child annotations?", st: "Published · in revision", sk: "rev", route: "vision" },
    { id: "q2", g: "grow", t: "How anatomy changes", q: "Where, when and how does the hip change shape as children grow?", st: "Accepted talk", sk: "rev", route: "generative" },
    { id: "q3", g: "fan", t: "One scan, many futures", q: "From one scan today, what range of shapes could this hip have in a few years?", st: "In progress", sk: "pg", route: "generative" },
    { id: "q4", g: "density", t: "Shape plus density", q: "Can bone density join 3D shape and time in one model, using routine scans?", st: "Exploring", sk: "grow", route: "simulation" },
    { id: "q5", g: "small", t: "Small, fast models", q: "How small can a 3D segmentation model get before it loses what matters?", st: "Published", sk: "pub", route: "software" },
    { id: "q6", g: "monitor", t: "A service that notices drift", q: "Can a hospital AI service watch its own inputs and warn before its predictions drift?", st: "Building", sk: "grow", route: "software" },
    { id: "q7", g: "ground", t: "Answers with sources", q: "How should an assistant show where its answer came from, and know when not to answer?", st: "Building", sk: "grow", route: "agents" }
  ],

  building: {
    now: [
      { id: "hipai", t: "Hospital-ready imaging AI", d: "A segmentation model as a service: scans in from a hospital image server, results back as standard medical files, with monitoring and medical-device documentation.", stack: "FastAPI · Redis · PostgreSQL · Kubernetes · Helm · MLflow · Prometheus · DICOMweb · FHIR",
        steps: [{ id: "s1", t: "Inference API", done: false }, { id: "s2", t: "Pull studies over DICOMweb", done: false }, { id: "s3", t: "Return DICOM SEG and FHIR reports", done: false }, { id: "s4", t: "Deploy on Kubernetes with Helm", done: false }, { id: "s5", t: "Drift monitoring and alerts", done: false }, { id: "s6", t: "IEC 62304-aligned documents", done: false }] },
      { id: "aws", t: "Reusable AI services on AWS", d: "A knowledge base with retrieval, a tool server for agents, document extraction with a vision-language model, and small image classifiers that run cheaply.", stack: "AWS CDK · Lambda · Step Functions · API Gateway · Bedrock · TypeScript · MCP",
        steps: [{ id: "s1", t: "Knowledge base with retrieval (RAG)", done: false }, { id: "s2", t: "MCP tool server for agents", done: false }, { id: "s3", t: "Document extraction", done: false }, { id: "s4", t: "int8 classifiers on Lambda", done: false }, { id: "s5", t: "Tests and CI", done: false }] }
    ],
    next: [
      { id: "azure", t: "Image search platform on Azure", d: "A pipeline from raw files to a database, and similarity search over medical images that compares two search engines.", stack: "Azure Container Apps · PostgreSQL · pgvector · Azure AI Search · Terraform",
        steps: [{ id: "s1", t: "Raw files to Parquet to PostgreSQL", done: false }, { id: "s2", t: "Similarity search, two engines compared", done: false }, { id: "s3", t: "Secured API with sign-in", done: false }, { id: "s4", t: "Infrastructure in Terraform", done: false }] },
      { id: "fmadapt", t: "Foundation-model adaptation under domain shift", d: "Zero-shot, LoRA and self-supervised adaptation of a medical foundation model from adult to child scans.", stack: "MONAI · LoRA · PyTorch DDP · DVC · MLflow",
        steps: [{ id: "s1", t: "Zero-shot baseline", done: false }, { id: "s2", t: "LoRA fine-tuning", done: false }, { id: "s3", t: "Self-supervised pretraining", done: false }, { id: "s4", t: "Uncertainty that flags failures", done: false }] }
    ],
    certs: [
      { id: "cloudcert", t: "AWS Machine Learning Engineer Associate or Azure AI Engineer", when: "Planned 2027" },
      { id: "ebrok", t: "eBROK, Dutch certificate in clinical research regulations", when: "Planned 2027" }
    ],
    done: [
      { id: "fed", t: "Federated learning hackathon", d: "Implemented federated training (FedAvg with NVIDIA FLARE) for predicting executive-function scores from MRI and phenotype data.", stack: "NVIDIA FLARE · PyTorch", when: "September 2026" }
    ]
  },

  papers: [
    { t: "PedVision: annotation-free bone segmentation in hand X-rays using foundation models", v: "Biomedical Signal Processing and Control", y: 2026, st: "Published", sk: "pub", topic: "seg" },
    { t: "Adult-to-child bone segmentation for MRI and CT, with no child labels", v: "Medical Image Analysis", y: 2026, st: "In revision", sk: "rev", topic: "seg", note: "Research question only until publication" },
    { t: "3D hip development in children", v: "CLINICCAI at MICCAI", y: 2026, st: "Oral talk", sk: "rev", topic: "shape" },
    { t: "Efficient knowledge distillation for 3D image segmentation via a sequence of biased student models", v: "ELVM workshop at CVPR", y: 2025, st: "Published", sk: "pub", topic: "eff" },
    { t: "Motion estimation in k-space for polar fMRI", v: "ISMRM", y: 2023, st: "Abstract", sk: "pg", topic: "img" },
    { t: "Beta-Rank: low-rank pruning of neural networks", v: "arXiv", y: 2023, st: "Preprint", sk: "pg", topic: "eff" },
    { t: "3D GAN and contrastive learning for COVID-19 CT segmentation", v: "Computers in Biology and Medicine", y: 2022, st: "Published", sk: "pub", topic: "seg" },
    { t: "CovidCTNet: an open-source deep learning approach to diagnose COVID-19 using small cohort of CT images", v: "npj Digital Medicine", y: 2021, st: "Published", sk: "pub", topic: "seg", note: "Equal first author" },
    { t: "FedZip: a compression framework for communication-efficient federated learning", v: "arXiv", y: 2021, st: "Preprint", sk: "pg", topic: "eff" },
    { t: "Battery use of smartwatch sensing", v: "Sensors", y: 2020, st: "Published", sk: "pub", topic: "other" },
    { t: "Mental arousal recognition, competition entry", v: "27th Iranian Conference on Electrical Engineering (ICEE)", y: 2019, st: "Published", sk: "pub", topic: "other" }
  ],
  topics: { seg: "Segmentation", shape: "3D shape", eff: "Efficient models", img: "Imaging physics", other: "Other" },

  podcast: {
    name: "ZorgAI",
    blurb: "Conversations about AI in health care. Zorg is the Dutch word for care.",
    episodes: ["Introduction", "Segment Anything (SAM), part 1 of 3", "Segment Anything (SAM), part 2 of 3", "Segment Anything (SAM), part 3 of 3", "ZorgAI-Code: no-code deep learning with Cursor"],
    soon: ["ZorgAI-Voice", "ZorgAI-Next"]
  }
};
