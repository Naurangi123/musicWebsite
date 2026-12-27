import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { addArtist } from "../services/apiServices";
import { FaTwitter, FaInstagram, FaFacebook, FaCheckCircle } from "react-icons/fa";

export default function ArtistPage() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [artistData, setArtistData] = useState({
    name: "",
    bio: "",
    imageFile: null,    // file upload
    imageUrl: "",       // image URL input
    website: "",
    socialMedia: {
      twitter: "",
      instagram: "",
      facebook: "",
    },
    nationality: "",
  });

  const [imagePreview, setImagePreview] = useState(null);

  const navigate = useNavigate();

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setArtistData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // If user edits imageUrl field, update preview (only if no file chosen)
    if (name === "imageUrl" && !artistData.imageFile) {
      setImagePreview(value);
    }
  };

  const handleSocialChange = (e) => {
    const { name, value } = e.target;
    setArtistData((prev) => ({
      ...prev,
      socialMedia: {
        ...prev.socialMedia,
        [name]: value,
      },
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setArtistData((prev) => ({
        ...prev,
        imageFile: file,
        imageUrl: "", // clear URL input if file chosen
      }));
      setImagePreview(URL.createObjectURL(file));
    } else {
      // If user clears the file input
      setArtistData((prev) => ({
        ...prev,
        imageFile: null,
      }));
      setImagePreview(artistData.imageUrl || null);
    }
  };

  const handleArtist = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append("name", artistData.name);
      formData.append("bio", artistData.bio);
      formData.append("website", artistData.website);
      formData.append("nationality", artistData.nationality);
      formData.append("social_media", JSON.stringify(artistData.socialMedia));

      // Priority: if file selected, send file; else send imageUrl string
      if (artistData.imageFile) {
        formData.append("image", artistData.imageFile);
      } else if (artistData.imageUrl.trim()) {
        formData.append("image_url", artistData.imageUrl.trim());
      }

      const data = await addArtist(formData);

      if (data) {
        setSuccess(true);
        setLoading(false);
        setTimeout(() => {
          navigate("/artists");
        }, 1500);
      }
    } catch (err) {
      setError(err);
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full min-h-screen justify-center items-center p-6 studio-panel">
      <div className="studio-panel p-8 rounded-lg shadow-lg w-full max-w-lg relative">
        <h2 className="text-3xl font-bold text-center studio-text mb-8">
          Artist Information
        </h2>

        <form onSubmit={handleArtist} className="space-y-6">
          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-lg studio-text mb-2">
              Artist Name <span className="studio-error">*</span>
            </label>
            <input
              type="text"
              name="name"
              id="name"
              placeholder="Enter Artist name"
              value={artistData.name}
              onChange={handleInputChange}
              required
              className="w-full p-3 border studio-line rounded-md shadow-sm focus:ring-2 focus:studio-focus"
            />
          </div>

          {/* Bio */}
          <div>
            <label htmlFor="bio" className="block text-lg studio-text mb-2">
              Bio <span className="studio-error">*</span>
            </label>
            <textarea
              name="bio"
              id="bio"
              placeholder="Enter artist bio"
              value={artistData.bio}
              onChange={handleInputChange}
              required
              rows={4}
              className="w-full p-3 border studio-line rounded-md shadow-sm focus:ring-2 focus:studio-focus resize-none"
            />
          </div>

          {/* Image Upload OR URL */}
          <div>
            <label className="block text-lg studio-text mb-2">Artist Image</label>

            {/* File upload */}
            <input
              type="file"
              id="imageFile"
              accept="image/*"
              onChange={handleImageChange}
              className="block w-full studio-text mb-2"
            />

            {/* OR text */}
            <p className="text-center mb-2 studio-muted font-semibold">OR</p>

            {/* Image URL input */}
            <input
              type="url"
              name="imageUrl"
              placeholder="Enter image URL"
              value={artistData.imageUrl}
              onChange={handleInputChange}
              className="w-full p-3 border studio-line rounded-md shadow-sm focus:ring-2 focus:studio-focus"
            />

            {/* Image preview (file or URL) */}
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Preview"
                className="mt-4 w-40 h-40 object-cover rounded-lg shadow-md mx-auto"
              />
            )}
          </div>

          {/* Website */}
          <div>
            <label htmlFor="website" className="block text-lg studio-text mb-2">
              Website
            </label>
            <input
              type="url"
              name="website"
              id="website"
              placeholder="Enter Website URL"
              value={artistData.website}
              onChange={handleInputChange}
              className="w-full p-3 border studio-line rounded-md shadow-sm focus:ring-2 focus:studio-focus"
            />
          </div>

          {/* Social Media URLs */}
          <div>
            <label className="block text-lg studio-text mb-2">Social Media</label>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <FaTwitter className="studio-link w-6 h-6" />
                <input
                  type="url"
                  name="twitter"
                  placeholder="Twitter URL"
                  value={artistData.socialMedia.twitter}
                  onChange={handleSocialChange}
                  className="w-full p-2 border studio-line rounded-md focus:ring-2 focus:studio-focus"
                />
              </div>
              <div className="flex items-center space-x-3">
                <FaInstagram className="studio-link w-6 h-6" />
                <input
                  type="url"
                  name="instagram"
                  placeholder="Instagram URL"
                  value={artistData.socialMedia.instagram}
                  onChange={handleSocialChange}
                  className="w-full p-2 border studio-line rounded-md focus:ring-2 focus:studio-focus"
                />
              </div>
              <div className="flex items-center space-x-3">
                <FaFacebook className="studio-link w-6 h-6" />
                <input
                  type="url"
                  name="facebook"
                  placeholder="Facebook URL"
                  value={artistData.socialMedia.facebook}
                  onChange={handleSocialChange}
                  className="w-full p-2 border studio-line rounded-md focus:ring-2 focus:studio-focus"
                />
              </div>
            </div>
          </div>

          {/* Nationality */}
          <div>
            <label htmlFor="nationality" className="block text-lg studio-text mb-2">
              Nationality
            </label>
            <input
              type="text"
              name="nationality"
              id="nationality"
              placeholder="Enter Nationality"
              value={artistData.nationality}
              onChange={handleInputChange}
              className="w-full p-3 border studio-line rounded-md shadow-sm focus:ring-2 focus:studio-focus"
            />
          </div>

          {/* Submit button with loading and success animation */}
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className={`px-8 py-3 rounded-md studio-text font-semibold focus:outline-none
                ${loading ? "studio-panel cursor-not-allowed" : "studio-action hover:studio-action"}`}
            >
              {loading ? (
                <svg
                  className="animate-spin h-6 w-6 studio-text mx-auto"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z"
                  ></path>
                </svg>
              ) : success ? (
                <div className="flex items-center space-x-2">
                  <FaCheckCircle className="studio-link w-6 h-6" />
                  <span>Success!</span>
                </div>
              ) : (
                "Submit"
              )}
            </button>
          </div>

          {/* Error message */}
          {error && (
            <p className="mt-4 studio-error font-semibold text-center">
              Error: {error.message || "Something went wrong."}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
