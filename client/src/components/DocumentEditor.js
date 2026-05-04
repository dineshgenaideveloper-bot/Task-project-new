import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, TextField, Button, Box, Typography,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Select, MenuItem, FormControl, InputLabel, Chip, Alert
} from '@mui/material';
import { Save as SaveIcon, ArrowBack as BackIcon, Share as ShareIcon } from '@mui/icons-material';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const DocumentEditor = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [shareDialog, setShareDialog] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [accessLevel, setAccessLevel] = useState('view');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchDocument();
  }, [id]);

  const fetchDocument = async () => {
    try {
      const response = await axios.get(`${API_URL}/documents/${id}`);
      setDocument(response.data);
      setTitle(response.data.title);
      setContent(response.data.content);
    } catch (error) {
      console.error('Failed to fetch document:', error);
      navigate('/');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/documents/${id}`, { title, content });
      setMessage('Document saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save document:', error);
      setMessage('Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    try {
      await axios.post(`${API_URL}/share/${id}`, {
        email: shareEmail,
        accessLevel
      });
      setShareDialog(false);
      setShareEmail('');
      setMessage('Document shared successfully!');
      setTimeout(() => setMessage(''), 3000);
      fetchDocument(); // Refresh to get updated share info
    } catch (error) {
      setMessage(error.response?.data?.error || 'Failed to share document');
    }
  };

  const modules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['clean']
    ],
  };

  if (!document) {
    return (
      <Container>
        <Typography>Loading...</Typography>
      </Container>
    );
  }

  const userData = JSON.parse(localStorage.getItem('user'));
  const isOwner = document.owner?._id === userData?.id;

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      {message && (
        <Alert severity={message.includes('success') ? 'success' : 'error'} sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}
      
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/')}>
          Back to Documents
        </Button>
        <Box>
          <Button
            variant="outlined"
            startIcon={<ShareIcon />}
            onClick={() => setShareDialog(true)}
            sx={{ mr: 2 }}
            disabled={!isOwner}
          >
            Share
          </Button>
          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </Box>
      </Box>

      <TextField
        fullWidth
        variant="outlined"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        sx={{ mb: 3 }}
        placeholder="Document Title"
      />

      <Box sx={{ mb: 3, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Owner: {document.owner?.name} ({document.owner?.email})
        </Typography>
        {document.sharedWith?.length > 0 && (
          <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
            <Typography variant="body2" color="textSecondary">
              Shared with:
            </Typography>
            {document.sharedWith.map((share) => (
              <Chip
                key={share.user._id}
                label={`${share.user.name} (${share.accessLevel})`}
                size="small"
              />
            ))}
          </Box>
        )}
      </Box>

      <Box sx={{ mb: 3, bgcolor: 'white', borderRadius: 1 }}>
        <ReactQuill
          value={content}
          onChange={setContent}
          modules={modules}
          theme="snow"
          style={{ height: '400px' }}
          placeholder="Start writing..."
        />
      </Box>

      {/* Share Dialog */}
      <Dialog open={shareDialog} onClose={() => setShareDialog(false)}>
        <DialogTitle>Share Document</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="User Email"
            type="email"
            fullWidth
            value={shareEmail}
            onChange={(e) => setShareEmail(e.target.value)}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth>
            <InputLabel>Access Level</InputLabel>
            <Select
              value={accessLevel}
              onChange={(e) => setAccessLevel(e.target.value)}
              label="Access Level"
            >
              <MenuItem value="view">View Only</MenuItem>
              <MenuItem value="edit">Edit</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareDialog(false)}>Cancel</Button>
          <Button onClick={handleShare} variant="contained">Share</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default DocumentEditor;