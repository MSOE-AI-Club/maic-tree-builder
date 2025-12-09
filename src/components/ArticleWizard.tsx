/**
 * Article Wizard - Create new learning tree articles with markdown editor
 */

import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  Button,
  Typography,
  Stepper,
  Step,
  StepLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Paper,
  Tabs,
  Tab,
  Autocomplete,
  Alert,
} from "@mui/material";
import MDEditor from "@uiw/react-md-editor";
import type { ArticleMetadata, ArticleOutput } from "../types";

interface ArticleWizardProps {
  open: boolean;
  onClose: () => void;
  onGenerate: (article: ArticleOutput) => void;
}

const DIFFICULTY_OPTIONS = ["easy", "intermediate", "advanced"];
const CATEGORY_SUGGESTIONS = [
  "Tutorial",
  "AI-Club",
  "Getting Started",
  "Machine Learning",
  "Deep Learning",
  "Computer Vision",
  "NLP",
  "Research",
];

const steps = ["Metadata", "Content", "Preview"];

// Article template with Learning Tree button
const getArticleTemplate = (title: string) => `<br>
<a href='/learning-tree?node=NEW_NODE_ID' style='
    background-color: #31313a;
    color: gainsboro;
    padding: 6px 16px;
    border: none
    border-radius: 4px;
    text-transform: uppercase;
    font-family: "Roboto", sans-serif;
    font-size: 1em;
    font-weight: bold;
    cursor: pointer;
    text-decoration: none;
    display: inline-block;'
>
  View in Learning Tree
</a>

<br>
<br>
<br>

## ${title}

Write your content here...

### Section 1

Add your first section content.

### Section 2

Add more sections as needed.

---

*Article written by [Your Name]*
`;

export default function ArticleWizard({
  open,
  onClose,
  onGenerate,
}: ArticleWizardProps) {
  const [activeStep, setActiveStep] = useState(0);
  const [previewTab, setPreviewTab] = useState(0);

  const [metadata, setMetadata] = useState<ArticleMetadata>({
    title: "",
    date: new Date().toLocaleDateString("en-GB"), // dd/mm/yyyy format
    authors: "",
    summary: "",
    image: "./images/tree-thumbnails/",
    type: "md",
    difficulty: "easy",
    categories: [],
  });

  const [markdownContent, setMarkdownContent] = useState("");

  const handleNext = () => {
    if (activeStep === 0 && !markdownContent) {
      // Generate template on first next
      setMarkdownContent(getArticleTemplate(metadata.title || "New Article"));
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleGenerate = () => {
    // Generate folder name from title
    const sanitizedTitle = metadata.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

    const folderName = `${sanitizedTitle}`;
    const markdownFilename = `${sanitizedTitle}.md`;

    const article: ArticleOutput = {
      folderName,
      markdownFilename,
      markdownContent,
      metadata,
    };

    onGenerate(article);
    handleClose();
  };

  const handleClose = () => {
    setActiveStep(0);
    setMetadata({
      title: "",
      date: new Date().toLocaleDateString("en-GB"),
      authors: "",
      summary: "",
      image: "./images/tree-thumbnails/",
      type: "md",
      difficulty: "easy",
      categories: [],
    });
    setMarkdownContent("");
    onClose();
  };

  const isMetadataValid = metadata.title.trim() && metadata.authors.trim();

  // Generate metadata.json preview
  const metadataJson = JSON.stringify(metadata, null, 2);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: { height: "90vh", maxHeight: "90vh" },
      }}
    >
      <DialogTitle>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography variant="h6">Article Wizard</Typography>
          <Stepper activeStep={activeStep} sx={{ width: "50%" }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
        </Box>
      </DialogTitle>

      <DialogContent
        sx={{ display: "flex", flexDirection: "column", overflow: "hidden" }}
      >
        {/* Step 0: Metadata */}
        {activeStep === 0 && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            <TextField
              label="Article Title"
              value={metadata.title}
              onChange={(e) =>
                setMetadata({ ...metadata, title: e.target.value })
              }
              fullWidth
              required
              autoFocus
            />

            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                label="Authors"
                value={metadata.authors}
                onChange={(e) =>
                  setMetadata({ ...metadata, authors: e.target.value })
                }
                fullWidth
                required
                placeholder="Name 1, Name 2"
              />
              <TextField
                label="Date"
                value={metadata.date}
                onChange={(e) =>
                  setMetadata({ ...metadata, date: e.target.value })
                }
                sx={{ width: 200 }}
                placeholder="dd/mm/yyyy"
              />
            </Box>

            <TextField
              label="Summary"
              value={metadata.summary}
              onChange={(e) =>
                setMetadata({ ...metadata, summary: e.target.value })
              }
              fullWidth
              multiline
              rows={3}
              placeholder="Brief description of the article..."
            />

            <Box sx={{ display: "flex", gap: 2 }}>
              <FormControl sx={{ minWidth: 150 }}>
                <InputLabel>Difficulty</InputLabel>
                <Select
                  value={metadata.difficulty}
                  label="Difficulty"
                  onChange={(e) =>
                    setMetadata({ ...metadata, difficulty: e.target.value })
                  }
                >
                  {DIFFICULTY_OPTIONS.map((diff) => (
                    <MenuItem key={diff} value={diff}>
                      {diff.charAt(0).toUpperCase() + diff.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Thumbnail Image Path"
                value={metadata.image}
                onChange={(e) =>
                  setMetadata({ ...metadata, image: e.target.value })
                }
                fullWidth
                placeholder="./images/tree-thumbnails/your-image.png"
              />
            </Box>

            <Autocomplete
              multiple
              freeSolo
              options={CATEGORY_SUGGESTIONS}
              value={
                Array.isArray(metadata.categories) ? metadata.categories : []
              }
              onChange={(_, newValue) =>
                setMetadata({ ...metadata, categories: newValue })
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Categories"
                  placeholder="Add categories..."
                />
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => {
                  const { key, ...tagProps } = getTagProps({ index });
                  return (
                    <Chip key={key} label={option} size="small" {...tagProps} />
                  );
                })
              }
            />
          </Box>
        )}

        {/* Step 1: Content Editor */}
        {activeStep === 1 && (
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Write your article content in Markdown. A template has been
              generated based on your title.
            </Typography>
            <Box sx={{ flex: 1, overflow: "hidden" }} data-color-mode="dark">
              <MDEditor
                value={markdownContent}
                onChange={(val) => setMarkdownContent(val || "")}
                height="100%"
                preview="live"
              />
            </Box>
          </Box>
        )}

        {/* Step 2: Preview */}
        {activeStep === 2 && (
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <Alert severity="info" sx={{ mb: 2 }}>
              Review your article before generating. Files will be created in a
              folder structure ready for maic-content.
            </Alert>

            <Tabs
              value={previewTab}
              onChange={(_, v) => setPreviewTab(v)}
              sx={{ mb: 2 }}
            >
              <Tab label="metadata.json" />
              <Tab label="Article Preview" />
              <Tab label="Folder Structure" />
            </Tabs>

            <Box sx={{ flex: 1, overflow: "auto" }}>
              {previewTab === 0 && (
                <Paper sx={{ p: 2, backgroundColor: "#1e1e1e" }}>
                  <pre
                    style={{
                      margin: 0,
                      color: "#d4d4d4",
                      fontSize: "0.875rem",
                    }}
                  >
                    {metadataJson}
                  </pre>
                </Paper>
              )}

              {previewTab === 1 && (
                <Box data-color-mode="dark">
                  <MDEditor.Markdown source={markdownContent} />
                </Box>
              )}

              {previewTab === 2 && (
                <Paper sx={{ p: 2, backgroundColor: "#1e1e1e" }}>
                  <Typography
                    variant="body2"
                    sx={{ color: "#d4d4d4", fontFamily: "monospace" }}
                  >
                    articles/
                    <br />
                    └── [category]/
                    <br />
                    &nbsp;&nbsp;&nbsp;&nbsp;└──{" "}
                    {metadata.title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "_")
                      .replace(/^_+|_+$/g, "") || "your_article"}
                    /
                    <br />
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;├──{" "}
                    {metadata.title
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "_")
                      .replace(/^_+|_+$/g, "") || "your_article"}
                    .md
                    <br />
                    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;└──
                    metadata.json
                  </Typography>
                </Paper>
              )}
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Box sx={{ flex: 1 }} />
        {activeStep > 0 && <Button onClick={handleBack}>Back</Button>}
        {activeStep < steps.length - 1 ? (
          <Button
            variant="contained"
            onClick={handleNext}
            disabled={activeStep === 0 && !isMetadataValid}
          >
            Next
          </Button>
        ) : (
          <Button variant="contained" onClick={handleGenerate} color="success">
            Generate Article
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
