import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Typography, Button, Card, CardContent,
  CardActions, Grid, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Chip, Box
} from '@mui/material';
import {
  Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon,
  Share as ShareIcon, Upload as UploadIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const Dashboard = () => {
  const [documents, setDocuments] = useState({ owned: [], shared: [] });
  const [openNewDoc, setOpenNewDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API_URL}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };

  const createDocument = async () => {
    try {
      const response = await axios.post(`${API_URL}/documents`, {
        title: newDocTitle || 'Untitled Document'
      });
      setOpenNewDoc(false);
      navigate(`/document/${response.data._id}`);
    } catch (error) {
      console.error('Failed to create document:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/documents/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      navigate(`/document/${response.data._id}`);
    } catch (error) {
      console.error('Failed to upload file:', error);
    }
  };

  const deleteDocument = async (id) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await axios.delete(`${API_URL}/documents/${id}`);
        fetchDocuments();
      } catch (error) {
        console.error('Failed to delete document:', error);
      }
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4">My Documents</Typography>
        <Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpenNewDoc(true)}
            sx={{ mr: 2 }}
          >
            New Document
          </Button>
          <Button
            variant="outlined"
            startIcon={<UploadIcon />}
            component="label"
          >
            Upload File
            <input
              type="file"
              hidden
              accept=".txt,.md,.docx"
              onChange={handleFileUpload}
            />
          </Button>
        </Box>
      </Box>

      {/* Owned Documents */}
      <Typography variant="h6" gutterBottom>Owned Documents</Typography>
      <Grid container spacing={3} mb={4}>
        {documents.owned?.map((doc) => (
          <Grid item xs={12} sm={6} md={4} key={doc._id}>
            <Card>
              <CardContent>
                <Typography variant="h6" noWrap>{doc.title}</Typography>
                <Typography variant="body2" color="textSecondary">
                  Last modified: {new Date(doc.lastModified).toLocaleDateString()}
                </Typography>
                {doc.sharedWith?.length > 0 && (
                  <Chip
                    label={`Shared with ${doc.sharedWith.length}`}
                    size="small"
                    sx={{ mt: 1 }}
                  />
                )}
              </CardContent>
              <CardActions>
                <IconButton onClick={() => navigate(`/document/${doc._id}`)}>
                  <EditIcon />
                </IconButton>
                <IconButton onClick={() => navigate(`/document/${doc._id}?share=true`)}>
                  <ShareIcon />
                </IconButton>
                <IconButton onClick={() => deleteDocument(doc._id)}>
                  <DeleteIcon />
                </IconButton>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Shared Documents */}
      {documents.shared?.length > 0 && (
        <>
          <Typography variant="h6" gutterBottom>Shared With Me</Typography>
          <Grid container spacing={3}>
            {documents.shared.map((doc) => (
              <Grid item xs={12} sm={6} md={4} key={doc._id}>
                <Card sx={{ border: '1px solid #e0e0e0' }}>
                  <CardContent>
                    <Typography variant="h6" noWrap>{doc.title}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      Owner: {doc.owner?.name || 'Unknown'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Access: {doc.sharedWith?.find(s => s.user === user?.id)?.accessLevel || 'view'}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <IconButton onClick={() => navigate(`/document/${doc._id}`)}>
                      <EditIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}

      {/* New Document Dialog */}
      <Dialog open={openNewDoc} onClose={() => setOpenNewDoc(false)}>
        <DialogTitle>Create New Document</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Document Title"
            fullWidth
            value={newDocTitle}
            onChange={(e) => setNewDocTitle(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && createDocument()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenNewDoc(false)}>Cancel</Button>
          <Button onClick={createDocument} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Dashboard;