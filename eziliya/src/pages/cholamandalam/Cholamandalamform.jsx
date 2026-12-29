import React, { useState, useEffect } from 'react';
import styles from './Cholamandalamform.module.css';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import StageCalculater from '../../components/stage calculater/StageCalculater';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** Serialize form values for React Router state; map file fields to data URLs and align report keys. */
function buildReportPayload(data) {
  const out = {};

  // First, copy all original fields (PascalCase from backend)
  for (const [k, v] of Object.entries(data)) {
    if (v != null && v !== '') {
      out[k] = v;
    }
  }

  const copyIf = (from, to) => {
    if (out[from] != null && out[from] !== '') out[to] = out[from];
  };

  // Map PascalCase backend fields to camelCase frontend fields
  const fieldMappings = {
    'ApplicantsNames': 'applicantsName',
    'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
    'DateofSiteVisit': 'dateOfSiteVisit',
    'DateofReportrelease': 'dateOfReportRelease',
    'ProposalIdApplicationNo': 'proposalIdApplicationNo',
    'TransactionType': 'transactionType',
    'BranchnameID': 'branchNameId',
    'Requestfrom': 'requestFrom',
    'NameofCurrentOwnerSeller': 'nameOfCurrentOwnerSeller',
    'NameofthePersonmetAtasite': 'nameOfPersonMetAtSite',
    'ContactDetailsOfPersonmetAtsite': 'contactDetailsOfPersonMetAtSite',
    'AddressAsperTRF': 'addressAsPerTRF',
    'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
    'AddressasperActualAtsite': 'addressAsPerActualSite',
    'StatusHolding': 'statusHolding',
    'DeleveryAgency': 'deliveryAgency',
    'TypeofProperty': 'typeOfProperty',
    'NameoftheState': 'nameOfState',
    'MainLocality': 'mainLocality',
    'SubLocality': 'subLocality',
    'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
    'NearestLandmark': 'nearestLandmark',
    'Pincode': 'pincode',
    'Occupationstatus': 'occupationStatus',
    'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
    'NameoftheCityTownVillage': 'nameOfCityTownVillage',
    'RoofConstructionType': 'roofConstructionType',
    'TypeofStructure': 'typeOfStructure',
    'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
    'LocatedonfloorNo': 'locatedOnFloorNo',
    'ExternalFinishing': 'externalFinishing',
    'InternalFinishing': 'internalFinishing',
    'TypesofFlooring': 'typesOfFlooring',
    'PresentAgeofBuilding': 'presentAgeOfBuilding',
    'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
    'Latitude': 'latitude',
    'Longitude': 'longitude',
    'InfrastructureintheArea': 'infrastructureInArea',
    'AmenitiesintheArea': 'amenitiesInArea',
    'ClassofLocality': 'classOfLocality',
    'TypeOfRoad': 'typeOfRoad',
    'WidthOfRoad': 'widthOfRoad',
    'ElectricficationElectricpole': 'electrification',
    'DistanceFromBusStopKM': 'distanceFromBusStop',
    'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
    'DistanceFromMainMarketKM': 'distanceFromMainMarket',
    'PropertyfallsunderSeismicZone': 'seismicZone',
    'PropertyfallsunderFloodZone': 'floodZone',
    'PropertyfallsunderCycloneZone': 'cycloneZone',
    'Uploadphotosatelitemap': 'satelliteMap',
    'UploadphotoHall': 'hallPhoto',
    'UploadphotoKichen': 'kitchenPhoto',
    'UploadphotoBedroom': 'bedroomPhoto',
    'UploadphotoOtherroom': 'otherRoomPhoto',
    'UploadphotoOther': 'otherPhoto',
    'UploadphotoExternalPhoto': 'externalPhoto',
    'UploadphotoFrontSIte': 'frontSitePhoto',
    'UploadphotoRoadSIte': 'roadSitePhoto',
    'UploadphotoSelfiWithProperty': 'selfieWithProperty',
    'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
  };

  // Apply all field mappings
  for (const [from, to] of Object.entries(fieldMappings)) {
    copyIf(from, to);
  }

  // Additional mappings for special cases
  copyIf('RateRangeofinthelocality', 'RateRangeofinthelocality(RSpersq.ft.)');
  copyIf(
    'LocalityzoningtypeasperLatestDevelopmentMasterPlan',
    'Locality/zoning typeasperLatestDevelopmentMasterPlan'
  );

  // Legacy file mappings (keep for backward compatibility)
  const fileToReport = {
    satelliteMap: 'Uploadphotosatelitemap',
    hall: 'UploadphotoHall',
    kitchen: 'UploadphotoKichen',
    bedroom: 'UploadphotoBedroom',
    otherRoom: 'UploadphotoOtherRoom',
    otherPhoto: 'UploadphotoOtherPhoto',
    externalPhoto: 'UploadphotoExternalPhoto',
    frontSite: 'UploadphotoFrontSite',
    roadSite: 'UploadphotoRoadSite',
    selfieWithProperty: 'UploadphotoSelfieWithProperty',
    selfieWithPerson: 'UploadphotoSelfieWithPerson',
    firmBackgroundLogo: 'firmBackgroundLogo',
  };

  // Define photo labels for each field
  const photoLabels = {
    'Uploadphotosatelitemap': 'Satellite Map',
    'UploadphotoHall': 'Hall',
    'UploadphotoKichen': 'Kitchen',
    'UploadphotoBedroom': 'Bedroom',
    'UploadphotoOtherRoom': 'Other Room',
    'UploadphotoOtherPhoto': 'Other Photo',
    'UploadphotoExternalPhoto': 'External Photo',
    'UploadphotoFrontSite': 'Front Site',
    'UploadphotoRoadSite': 'Road Site',
    'UploadphotoSelfieWithProperty': 'Selfie with Property',
    'UploadphotoSelfieWithPerson': 'Selfie with Person'
  };

  // First pass: collect all uploaded photos with their original labels
  const uploadedPhotos = [];
  for (const [from, to] of Object.entries(fileToReport)) {
    if (out[from] != null && out[from] !== '') {
      uploadedPhotos.push({
        from,
        to,
        data: out[from],
        label: photoLabels[to] || to
      });
    }
  }

  // Second pass: fill placeholders in order with photos and labels
  // Define the order of photo placeholders
  const photoPlaceholders = [
    'Uploadphotosatelitemap',
    'UploadphotoHall',
    'UploadphotoKichen',
    'UploadphotoBedroom',
    'UploadphotoOtherRoom',
    'UploadphotoOtherPhoto',
    'UploadphotoExternalPhoto',
    'UploadphotoFrontSite',
    'UploadphotoRoadSite',
    'UploadphotoSelfieWithProperty',
    'UploadphotoSelfieWithPerson'
  ];

  let photoIndex = 0;
  for (const placeholder of photoPlaceholders) {
    if (photoIndex < uploadedPhotos.length) {
      // Assign the next uploaded photo to this placeholder
      out[placeholder] = uploadedPhotos[photoIndex].data;
      // Store the original label for this photo
      out[placeholder + '_label'] = uploadedPhotos[photoIndex].label;
      photoIndex++;
    }
  }

  console.log('=== buildReportPayload Complete ===');
  console.log('Input fields:', Object.keys(data).length);
  console.log('Output fields:', Object.keys(out).length);
  console.log('Sample mapped fields:', {
    applicantsName: out.applicantsName,
    dateOfTechnicalInitiation: out.dateOfTechnicalInitiation,
    proposalIdApplicationNo: out.proposalIdApplicationNo
  });

  return out;
}

export default function Cholamandalamform() {
  const [formData, setFormData] = useState({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedFormId, setSavedFormId] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 12;

  // Page titles for navigation
  const pageConfig = [
    { page: 1, title: 'General Information', section: 'general' },
    { page: 2, title: 'Basic Details', section: 'basic' },
    { page: 3, title: 'Boundaries', section: 'boundaries' },
    { page: 4, title: 'Area & Accommodation', section: 'area' },
    { page: 5, title: 'Building Approvals', section: 'approvals' },
    { page: 6, title: 'Property Valuation', section: 'valuation' },
    { page: 7, title: 'Flat/Shop Valuation', section: 'flat-valuation' },
    { page: 8, title: 'Stage of Construction', section: 'construction' },
    { page: 9, title: 'Guideline & Distress Value', section: 'guideline' },
    { page: 10, title: 'Remarks/Observations', section: 'remarks' },
    { page: 11, title: 'Declaration', section: 'declaration' },
    { page: 12, title: 'Photo Uploads', section: 'photos' }
  ];

  // Navigation handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageClick = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [showCalculator, setShowCalculator] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Load existing form data if editing
  useEffect(() => {
    const loadFormData = async () => {
      const formId = location.state?.formId;
      if (formId) {
        try {
          const response = await axios.get(`${API_BASE_URL}/ausmall-finance-form/${formId}`);

          console.log('Form load response:', response.data); // Debug log

          if (response.data.success && response.data.data) {
            setSavedFormId(formId);
            const loadedData = response.data.data;
            console.log('Loaded form data from DB:', loadedData); // Debug log

            // Convert PascalCase backend fields to camelCase frontend fields for display
            const backendToFrontendMapping = {
              'BankName': 'bankName',
              'LoanAmount': 'loanAmount',
              'NameofvaluationAgency': 'nameOfvaluationAgency',
              'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
              'ApplicantsNames': 'applicantsName',
              'DateofSiteVisit': 'dateOfSiteVisit',
              'Requestform': 'requestFrom',
              'DateofReportrelease': 'dateOfReportRelease',
              'ProposalIdApplicationNo': 'proposalIdApplicationNo',
              'TransactionType': 'transactionType',
              'BranchnameID': 'branchNameId',
              'NameofCurrentOwnerSeller': 'currentOwnerSellerName',
              'NameofthePersonmetAtasite': 'personMetAtSiteName',
              'ContactDetailsOfPersonmetAtsite': 'contactNoForPersonMet',
              'AddressAsperTRF': 'addressAsPerTRF',
              'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
              'AddressasperActualAtsite': 'addressAsPerActualSite',
              'StatusHolding': 'statusHolding',
              'DeleveryAgency': 'deliveryAgency',
              'TypeofProperty': 'typeOfProperty',
              'NameoftheState': 'nameOfState',
              'MainLocality': 'mainLocality',
              'SubLocality': 'subLocality',
              'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
              'NearestLandmark': 'nearestLandmark',
              'Pincode': 'pincode',
              'Occupationstatus': 'occupationStatus',
              'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
              'NameoftheCityTownVillage': 'nameOfCityTownVillage',
              'RoofConstructionType': 'roofConstructionType',
              'TypeofStructure': 'typeOfStructure',
              'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
              'LocatedonfloorNo': 'locatedOnFloorNo',
              'ExternalFinishing': 'externalFinishing',
              'InternalFinishing': 'internalFinishing',
              'TypesofFlooring': 'typesOfFlooring',
              'PresentAgeofBuilding': 'presentAgeOfBuilding',
              'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
              'Latitude': 'latitude',
              'Longitude': 'longitude',
              'InfrastructureintheArea': 'infrastructureInArea',
              'AmenitiesintheArea': 'amenitiesInArea',
              'ClassofLocality': 'classOfLocality',
              'TypeOfRoad': 'typeOfRoad',
              'WidthOfRoad': 'widthOfRoad',
              'ElectricficationElectricpole': 'electrification',
              'DistanceFromBusStopKM': 'distanceFromBusStop',
              'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
              'DistanceFromMainMarketKM': 'distanceFromMainMarket',
              'PropertyfallsunderSeismicZone': 'seismicZone',
              'PropertyfallsunderFloodZone': 'floodZone',
              'PropertyfallsunderCycloneZone': 'cycloneZone',
              'Uploadphotosatelitemap': 'satelliteMap',
              'UploadphotoHall': 'hall',
              'UploadphotoKichen': 'kitchen',
              'UploadphotoBedroom': 'bedroom',
              'UploadphotoOtherroom': 'otherRoom',
              'UploadphotoOther': 'otherPhoto',
              'UploadphotoExternalPhoto': 'externalPhoto',
              'UploadphotoFrontSIte': 'frontSite',
              'UploadphotoRoadSIte': 'roadSite',
              'UploadphotoSelfiWithProperty': 'selfieWithProperty',
              'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
            };

            const convertedData = {};

            // Convert backend fields to frontend fields
            for (const [backendKey, frontendKey] of Object.entries(backendToFrontendMapping)) {
              if (loadedData[backendKey] !== undefined && loadedData[backendKey] !== null && loadedData[backendKey] !== '') {
                convertedData[frontendKey] = loadedData[backendKey];
              }
            }

            // Also keep original PascalCase fields for compatibility
            for (const [key, value] of Object.entries(loadedData)) {
              if (!backendToFrontendMapping[key] && value !== undefined && value !== null && value !== '') {
                convertedData[key] = value;
              }
            }

            console.log('Converted data for frontend:', convertedData);
            console.log('Photo fields loaded:', {
              satelliteMap: convertedData.satelliteMap ? 'YES' : 'NO',
              hall: convertedData.hall ? 'YES' : 'NO',
              kitchen: convertedData.kitchen ? 'YES' : 'NO'
            });

            setFormData(convertedData);
          } else {
            console.error('Invalid response structure:', response.data);
            alert('Failed to load form data: Invalid response format');
          }
        } catch (error) {
          console.error('Error loading form:', error);
          console.error('Error details:', error.response?.data);
          alert(`Failed to load form data: ${error.response?.data?.message || error.message}`);
        }
      }
    };
    loadFormData();
  }, [location.state]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    console.log(`Field changed: ${name} = ${value}`); // Debug log

    // Handle file inputs
    if (type === 'file' && files && files[0]) {
      const file = files[0];
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    // Update form data and calculate dependent fields
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Auto-calculate TotalValue when SBUA or AdoptedRate changes
      if (name === 'SBUA' || name === 'AdoptedRate') {
        const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
        const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;

        console.log('Auto-calc triggered:', { name, value, sbua, adoptedRate }); // Debug

        // Calculate: SBUA × Adopted Rate = Total Value
        const totalValue = sbua * adoptedRate;

        console.log('Calculated TotalValue:', totalValue); // Debug

        // Only update if both values are present
        if (sbua > 0 && adoptedRate > 0) {
          updated.TotalValue = totalValue.toFixed(2);
          console.log('Updated TotalValue:', updated.TotalValue); // Debug
        } else if (sbua === 0 || adoptedRate === 0) {
          updated.TotalValue = '0';
        }

        // Also recalculate TotalFairMarketValue (for Flat/Shop/Office) when SBUA or AdoptedRate changes
        const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
        const newTotalValue = parseFloat(updated.TotalValue) || 0;

        // Calculate: (SBUA × Adopted Rate) + Additional Cost = Total Fair Market Value
        const totalFairMarketValue = newTotalValue + additionalsCost;

        if (newTotalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValue (for Flat/Shop/Office) when TotalValue or AdditionalsCost changes
      if (name === 'TotalValue' || name === 'AdditionalsCost') {
        const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
        const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;

        console.log('TotalValue + AdditionalsCost calculation:', {
          name,
          value,
          totalValue,
          additionalsCost
        }); // Debug

        // Calculate: Total Value + Additional Cost = Total Fair Market Value (for Flat/Shop/Office)
        const totalFairMarketValue = totalValue + additionalsCost;

        console.log('Calculated TotalFairMarketValue:', totalFairMarketValue); // Debug

        if (totalValue > 0 || additionalsCost > 0) {
          updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);

          console.log('Updated values:', {
            TotalFairMarketValue: updated.TotalFairMarketValue
          }); // Debug
        } else {
          updated.TotalFairMarketValue = '0';
        }
      }

      // Auto-calculate TotalLandValue when LandPlotArea, RecommendedRate, or SpecialAmenities changes
      if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
        const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
        const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
        const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;

        // Calculate: (Land Area × Recommended Rate)  = Total Land Value
        const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;

        if (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) {
          updated.TotalLandValue = totalLandValue.toFixed(2);
        } else {
          updated.TotalLandValue = '0';
        }
      }

      // Auto-calculate Totalvalue when AdoptableBuiltUpArea or ConstructionCost changes
      if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
        const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
        const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;

        // Calculate: Adoptable Built-up Area × Construction Cost = Total Construction Value
        const totalConstructionValue = adoptableBuiltUpArea * constructionCost;

        if (adoptableBuiltUpArea > 0 || constructionCost > 0) {
          updated.Totalvalue = totalConstructionValue.toFixed(2);
        } else {
          updated.Totalvalue = '0';
        }
      }

      // Auto-calculate TotalFairMarketValues (for Independent House/Bungalow) when Totalvalue, TotalLandValue, or AdditionalCosts changes
      if (name === 'Totalvalue' || name === 'TotalLandValue' || name === 'AdditionalCosts') {
        const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
        const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
        const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;

        // Calculate: Total Land Value + Total Construction Value + Additional Amenities Cost = Total Fair Market Value (for Independent House/Bungalow)
        const totalFairMarketValueHouse = totalLandValue + totalConstructionValue + additionalCosts;

        if (totalConstructionValue > 0 || totalLandValue > 0 || additionalCosts > 0) {
          updated.TotalFairMarketValues = totalFairMarketValueHouse.toFixed(2);
        } else {
          updated.TotalFairMarketValues = '0';
        }
      }

      return updated;
    });
  };

  const handleImageChange = (fieldName, e) => {
    const file = e.target.files[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          [fieldName]: reader.result // Store base64 data URL
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setSaveMessage('');
    try {

      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Send all form data directly (model expects flat structure)
      const payload = {
        ...convertedData,
        status: 'draft'
      };

      console.log('=== SAVE DRAFT DEBUG ===');
      console.log('Form Data being saved:', formData);
      console.log('Converted payload being sent:', payload);
      console.log('Number of fields:', Object.keys(payload).length);

      let response;
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      if (savedFormId) {
        // Update existing draft
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Update response:', response.data);
        setSaveMessage('Draft updated successfully!');
        alert('Draft updated successfully!');
      } else {
        // Create new draft
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Create response:', response.data);
        setSavedFormId(response.data.data._id);
        setSaveMessage('Draft saved successfully! You can continue editing or submit when ready.');
        alert('Draft saved successfully! You can continue editing or submit when ready.');
      }

      // DO NOT navigate - stay on the form page so user can continue editing
    } catch (error) {
      console.error('Error saving draft:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to save draft: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUploading(true);

    console.log('=== FORM SUBMISSION STARTED ===');
    console.log('Current formData:', formData);
    console.log('Number of fields:', Object.keys(formData).length);

    try {
      // Convert camelCase frontend fields to PascalCase backend fields
      const convertedData = {};

      // Field name mapping from frontend (camelCase) to backend (PascalCase)
      const fieldMapping = {
        'bankName': 'BankName',
        'loanAmount': 'LoanAmount',
        'nameOfvaluationAgency': 'NameofvaluationAgency',
        'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
        'applicantsName': 'ApplicantsNames',
        'dateOfSiteVisit': 'DateofSiteVisit',
        'requestFrom': 'Requestform',
        'dateOfReportRelease': 'DateofReportrelease',
        'proposalIdApplicationNo': 'ProposalIdApplicationNo',
        'transactionType': 'TransactionType',
        'branchNameId': 'BranchnameID',
        'requestedFrom': 'Requestfrom',
        'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
        'personMetAtSiteName': 'NameofthePersonmetAtasite',
        'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
        'addressAsPerTRF': 'AddressAsperTRF',
        'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
        'addressAsPerActualSite': 'AddressasperActualAtsite',
        'statusHolding': 'StatusHolding',
        'deliveryAgency': 'DeleveryAgency',
        'typeOfProperty': 'TypeofProperty',
        'nameOfState': 'NameoftheState',
        'mainLocality': 'MainLocality',
        'subLocality': 'SubLocality',
        'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
        'nearestLandmark': 'NearestLandmark',
        'pincode': 'Pincode',
        'occupationStatus': 'Occupationstatus',
        'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
        'propertyUsage': 'propertyUsage',
        'propertyIdentified': 'propertyidentified',
        'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
        'propertyIdentifiedThrough': 'propertyidentifiedThrough',
        'nameOfCityTownVillage': 'NameoftheCityTownVillage',
        'roofConstructionType': 'RoofConstructionType',
        'typeOfStructure': 'TypeofStructure',
        'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
        'locatedOnFloorNo': 'LocatedonfloorNo',
        'externalFinishing': 'ExternalFinishing',
        'internalFinishing': 'InternalFinishing',
        'typesOfFlooring': 'TypesofFlooring',
        'presentAgeOfBuilding': 'PresentAgeofBuilding',
        'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
        'latitude': 'Latitude',
        'longitude': 'Longitude',
        'infrastructureInArea': 'InfrastructureintheArea',
        'amenitiesInArea': 'AmenitiesintheArea',
        'classOfLocality': 'ClassofLocality',
        'typeOfRoad': 'TypeOfRoad',
        'widthOfRoad': 'WidthOfRoad',
        'electrification': 'ElectricficationElectricpole',
        'distanceFromBusStop': 'DistanceFromBusStopKM',
        'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
        'distanceFromMainMarket': 'DistanceFromMainMarketKM',
        'seismicZone': 'PropertyfallsunderSeismicZone',
        'floodZone': 'PropertyfallsunderFloodZone',
        'cycloneZone': 'PropertyfallsunderCycloneZone',
        'satelliteMap': 'Uploadphotosatelitemap',
        'hall': 'UploadphotoHall',
        'kitchen': 'UploadphotoKichen',
        'bedroom': 'UploadphotoBedroom',
        'otherRoom': 'UploadphotoOtherroom',
        'otherPhoto': 'UploadphotoOther',
        'externalPhoto': 'UploadphotoExternalPhoto',
        'frontSite': 'UploadphotoFrontSIte',
        'roadSite': 'UploadphotoRoadSIte',
        'selfieWithProperty': 'UploadphotoSelfiWithProperty',
        'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
      };

      // Convert all fields
      for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
        if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
          convertedData[backendKey] = formData[frontendKey];
        }
      }

      // Also include any fields that are already in PascalCase (from loaded data)
      for (const [key, value] of Object.entries(formData)) {
        if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
          convertedData[key] = value;
        }
      }

      // Update status to submitted and save to backend
      const payload = {
        ...convertedData,
        status: 'submitted'
      };

      console.log('Submitting form with status=submitted to backend...');

      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      let response;
      if (savedFormId) {
        // Update existing form with submitted status
        response = await axios.put(
          `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
          payload,
          { headers }
        );
        console.log('Form updated with submitted status:', response.data);
      } else {
        // Create new form with submitted status
        response = await axios.post(
          `${API_BASE_URL}/ausmall-finance-form/create`,
          payload,
          { headers }
        );
        console.log('Form created with submitted status:', response.data);
        setSavedFormId(response.data.data._id);
      }

      // Build report payload for final report page
      const reportPayload = buildReportPayload(formData);

      console.log('Form data prepared for final report');
      console.log('Navigating to final report...');

      // Show success notification
      alert('Form submitted successfully! Redirecting to final report...');

      // Determine which final report to navigate to based on current path
      let reportRoute = '/Jana-report'; // default
      const currentPath = location.pathname;

      if (currentPath.includes('Sundaram')) {
        reportRoute = '/Sundaram-report';
      } else if (currentPath.includes('Cholamandalam')) {
        reportRoute = '/Cholamandalam-report';
      } else if (currentPath.includes('Godrejcapital')) {
        reportRoute = '/Godrejcapital-report';
      } else if (currentPath.includes('LandTfinance')) {
        reportRoute = '/LandTfinance-report';
      } else if (currentPath.includes('UgroCapital')) {
        reportRoute = '/UgroCapital-report';
      } else if (currentPath.includes('Nido')) {
        reportRoute = '/Nido-report';
      } else if (currentPath.includes('Idfc')) {
        reportRoute = '/Idfc-report';
      } else if (currentPath.includes('YesBank')) {
        reportRoute = '/YesBank-report';
      } else if (currentPath.includes('JalgaonBank')) {
        reportRoute = '/JalgaonBank-report';
      } else if (currentPath.includes('MotilalOswalBank')) {
        reportRoute = '/MotilalOswalBank-report';
      } else if (currentPath.includes('StarHousing')) {
        reportRoute = '/StarHousing-report';
      } else if (currentPath.includes('CapitalIndia')) {
        reportRoute = '/CapitalIndia-report';
      } else if (currentPath.includes('SvatantraHousingFinanceCorporation')) {
        reportRoute = '/SvatantraHousingFinanceCorporation-report';
      } else if (currentPath.includes('CreditSaisitionIndia')) {
        reportRoute = '/CreditSaisitionIndia-report';
      } else if (currentPath.includes('IflFinance')) {
        reportRoute = '/IflFinance-report';
      } else if (currentPath.includes('LaxmiIndiaFinance')) {
        reportRoute = '/LaxmiIndiaFinance-report';
      } else if (currentPath.includes('PeopleHomeFinance')) {
        reportRoute = '/PeopleHomeFinance-report';
      } else if (currentPath.includes('SitaraHousingFinance')) {
        reportRoute = '/SitaraHousingFinance-report';
      } else if (currentPath.includes('Smfg')) {
        reportRoute = '/Smfg-report';
      } else if (currentPath.includes('UnnatiFinserv')) {
        reportRoute = '/UnnatiFinserv-report';
      } else if (currentPath.includes('WesternCapital')) {
        reportRoute = '/WesternCapital-report';
      } else if (currentPath.includes('Jana')) {
        reportRoute = '/Jana-report';
      } else if (currentPath.includes('ausmallfinance')) {
        reportRoute = '/ausmallfinance-report';
      }

      console.log('Navigating to:', reportRoute);

      // Navigate to appropriate final report with formData
      navigate(reportRoute, {
        state: {
          formData: reportPayload
        }
      });

    } catch (error) {
      console.error('Error submitting form:', error);
      console.error('Error details:', error.response?.data);
      alert(`Failed to submit form: ${error.response?.data?.message || error.message}`);
    } finally {
      setIsUploading(false);
    }
  };



  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={styles.quickAccessNav}>
        <h3 className={styles.navTitle}>Quick Access Tools</h3>
        <div className={styles.quickAccessButtons}>
          <a
            href="https://mail.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.gmail}`}
            title="Open Gmail"
          >
            <span className={styles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a
            href="https://web.whatsapp.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.whatsapp}`}
            title="Open WhatsApp"
          >
            <span className={styles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maps}`}
            title="Open Google Maps"
          >
            <span className={styles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a
            href="https://chat.openai.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.chatgpt}`}
            title="Open ChatGPT"
          >
            <span className={styles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a
            href="https://eASR.igrmaharashtra.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.esar}`}
            title="Maharashtra eSAR Rates"
          >
            <span className={styles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a
            href="https://maharera.maharashtra.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.quickAccessBtn} ${styles.maharera}`}
            title="MahaRERA Search Project"
          >
            <span className={styles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button
            type="button"
            onClick={() => setShowCalculator(!showCalculator)}
            className={`${styles.quickAccessBtn} ${styles.calculator}`}
            title="Stage Calculator"
          >
            <span className={styles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={styles.calculatorModal}>
          <div className={styles.calculatorModalContent}>
            <button
              className={styles.closeCalculator}
              onClick={() => setShowCalculator(false)}
              type="button"
            >
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}
      {/* Progress Bar */}
      <div className={styles.progressContainer}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressBarFill}
            style={{ width: `${((currentPage - 1) / (totalPages - 1)) * 100}%` }}
          />
          {pageConfig.map((config) => (
            <div
              key={config.page}
              className={`${styles.progressStep} ${currentPage === config.page ? styles.active : ''
                } ${currentPage > config.page ? styles.completed : ''}`}
              onClick={() => handlePageClick(config.page)}
            >
              <div className={styles.stepCircle}>
                {currentPage > config.page ? '' : config.page}
              </div>
              <span className={styles.stepLabel}>{config.title}</span>
            </div>
          ))}
        </div>
      </div>




      <form className={styles.form} onSubmit={handleSubmit}>

        <h2 className={styles.pageTitle}>TECHNICAL VALUVATION REPORT</h2>

        {/* Page Content Wrapper */}
        <div className={styles.pageContent}>
          <h3 className={styles.pageTitle}>{pageConfig[currentPage - 1].title}</h3>

          {/* PAGE 1: General Information */}
          {currentPage === 1 && (
            <>
              <label htmlFor="bankName">Bank Name :</label><br></br>
              <input list="BankNameList" name='bankName' id="bankName" className={styles.input} value={formData.bankName || formData.BankName || ''} onChange={handleChange} />
              <datalist id="BankNameList">
                <option value="AU Small Finance Bank">AU Small Finance Bank</option>
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Axis Bank">Axis Bank</option>
                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                <option value="Yes Bank">Yes Bank</option>
                <option value="IDFC First Bank">IDFC First Bank</option>
                <option value="Other">Other</option>
              </datalist><br></br>

              <label htmlFor="loanAmount">Loan Amount (₹) :</label><br></br>
              <input type='number' name='loanAmount' id="loanAmount" className={styles.input} value={formData.loanAmount || formData.LoanAmount || ''} onChange={handleChange} placeholder="Enter loan amount"></input><br></br>


              <label htmlFor="proposalIdApplicationNo">Application No :</label>
              <input
                autoComplete="off"
                type="text"
                name="proposalIdApplicationNo"
                id="proposalIdApplicationNo"
                value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ""}
                onChange={handleChange}
              />
              <br />

              <label htmlFor="branchNameId">Branch name/ID :</label>
              <input
                autoComplete="off"
                type="text"
                name="branchNameId"
                id="branchNameId"
                value={formData.branchNameId || formData.BranchNameId || ""}
                onChange={handleChange}
              />
              <br />

              <label htmlFor="applicantsName">Applicant/s Name/s :</label>
              <input
                autoComplete="off"
                type="text"
                name="applicantsName"
                id="applicantsName"
                value={formData.applicantsName || formData.ApplicantsName || ""}
                onChange={handleChange}
              />

              <label htmlFor="contactNoForPersonMet">Contact Number:</label>
              <br />
              <input
                autoComplete="off"
                type="number"
                name="contactNoForPersonMet"
                id="contactNoForPersonMet"
                value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ""}
                onChange={handleChange}
              />
              <br />

              <label htmlFor="dateOfTechnicalInitiation">Date of Technical Initiation :</label>
              <input
                autoComplete="off"
                type="text"
                name="dateOfTechnicalInitiation"
                id="dateOfTechnicalInitiation"
                value={formData.dateOfTechnicalInitiation || formData.DateOfTechnicalInitiation || ""}
                onChange={handleChange}
              />

              <label htmlFor="dateOfReportRelease">Date of Completion :</label>
              <input
                autoComplete="off"
                type="text"
                name="dateOfReportRelease"
                id="dateOfReportRelease"
                value={formData.dateOfReportRelease || formData.DateOfReportRelease || ""}
                onChange={handleChange}
              />

              <div className="form-group">
                <label htmlFor="nameOfvaluationAgency">Done By:</label>
                <input
                  autoComplete="off"
                  list="Name of valuation Agency"
                  name="nameOfvaluationAgency"
                  id="nameOfvaluationAgency"
                  value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || ""}
                  onChange={handleChange}
                />
                <datalist id="Name of valuation Agency">
                  <option value="VASTUVISHWA , PANKAJ SUDAM BAGULVishal">
                    VASTUVISHWA , PANKAJ SUDAM BAGUL
                  </option>
                  <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">
                    VASTUVISHWA , PANKAJ SUDAM BAGUL
                  </option>
                </datalist>
              </div>
            </>
          )}

          {/* PAGE 2: Basic Details */}
          {currentPage === 2 && (
            <>
              <h3>Property Information</h3>

              <div className="form-group">
                <label htmlFor="currentOwnerSellerName">Property Owner Name :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="currentOwnerSellerName"
                  id="currentOwnerSellerName"
                  value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="addressAsPerLegalDocuments">Address of Property :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="addressAsPerLegalDocuments"
                  id="addressAsPerLegalDocuments"
                  value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="addressAsPerActualSite">
                  ADDRESS OF PROPERTY AS PER THE SITE :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="addressAsPerActualSite"
                  id="addressAsPerActualSite"
                  value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="addressAsPerDocument">
                  ADDRESS OF PROPERTY AS PER DOCUMENT :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="addressAsPerDocument"
                  id="addressAsPerDocument"
                  value={formData.addressAsPerDocument || formData.AddressAsPerDocument || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="typeOfProperty">Type of Property :</label>
                <input
                  autoComplete="off"
                  list="TypeofProperty"
                  name="typeOfProperty"
                  id="typeOfProperty"
                  value={formData.typeOfProperty || formData.TypeOfProperty || ""}
                  onChange={handleChange}
                />
                <datalist id="TypeofProperty">
                  <option value="Flat"></option>
                  <option value="Bungalow"></option>
                  <option value="Row House"></option>
                  <option value="Duplex"></option>
                  <option value="Shop"></option>
                  <option value="Godown"></option>
                  <option value="Office"></option>
                  <option value="Industrial"></option>
                  <option value="Plot"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="buildingType">Building type:</label>
                <input
                  autoComplete="off"
                  list="BuildingTypeList"
                  name="buildingType"
                  id="buildingType"
                  value={formData.buildingType || formData.BuildingType || ""}
                  onChange={handleChange}
                />
                <datalist id="BuildingTypeList">
                  <option value="Flat"></option>
                  <option value="Bungalow"></option>
                  <option value="Row House"></option>
                  <option value="Duplex"></option>
                  <option value="Shop"></option>
                  <option value="Godown"></option>
                  <option value="Office"></option>
                  <option value="Industrial"></option>
                  <option value="Plot"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="dateOfSiteVisit">Date of Site Visit :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="dateOfSiteVisit"
                  id="dateOfSiteVisit"
                  value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="Streetonwhichpropertyislocated">
                  Location of the Property :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="Streetonwhichpropertyislocated"
                  id="Streetonwhichpropertyislocated"
                  value={formData.streetonwhichpropertyislocated || formData.Streetonwhichpropertyislocated || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DistanceFromMainMarket">
                  Proximity to Civic Amenities Within 3kms:
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DistanceFromMainMarket"
                  id="DistanceFromMainMarket"
                  value={formData.distanceFromMainMarket || formData.DistanceFromMainMarket || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ClassOfLocality">Locality for Neighborhood :</label>
                <input
                  autoComplete="off"
                  list="Class of Locality"
                  name="ClassOfLocality"
                  id="ClassOfLocality"
                  value={formData.classOfLocality || formData.ClassOfLocality || ""}
                  onChange={handleChange}
                />
                <datalist id="Class of Locality">
                  <option value="High-end Class"></option>
                  <option value="Upper-Mid-end Class"></option>
                  <option value="Mid-end Class"></option>
                  <option value="Lower Class"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="PropertyUsage">Actual Property Usage :</label>
                <input
                  autoComplete="off"
                  list="PropertyUsageList"
                  name="PropertyUsage"
                  id="PropertyUsage"
                  value={formData.propertyUsage || formData.PropertyUsage || ""}
                  onChange={handleChange}
                />
                <datalist id="PropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="OccupancyDetails">Occupancy Details :</label>
                <input
                  autoComplete="off"
                  list="OccupancyDetailsList"
                  name="OccupancyDetails"
                  id="OccupancyDetails"
                  value={formData.occupancyDetails || formData.OccupancyDetails || ""}
                  onChange={handleChange}
                />
                <datalist id="OccupancyDetailsList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="ApprovedPropertyUsage">Approved Property Usages :</label>
                <input
                  autoComplete="off"
                  list="ApprovedPropertyUsageList"
                  name="ApprovedPropertyUsage"
                  id="ApprovedPropertyUsage"
                  value={formData.approvedPropertyUsage || formData.ApprovedPropertyUsage || ""}
                  onChange={handleChange}
                />
                <datalist id="ApprovedPropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>
              <br />
              <div className="form-group">
                <label htmlFor="TypeOfStructure">Type of Construction :</label>
                <input
                  autoComplete="off"
                  list="Type of Structure"
                  name="TypeOfStructure"
                  id="TypeOfStructure"
                  value={formData.typeOfStructure || formData.TypeOfStructure || ""}
                  onChange={handleChange}
                />
                <datalist id="Type of Structure">
                  <option value="RCC"></option>
                  <option value="Load Bearing"></option>
                  <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
                </datalist>
              </div>

              <h3>TECHNICAL VALUATION DETAILS:</h3>

              <div className="form-group">
                <label htmlFor="typeOfProperty">Type of Property :</label>
                <input
                  autoComplete="off"
                  list="TypeofProperty"
                  name="typeOfProperty"
                  id="typeOfProperty"
                  value={formData.typeOfProperty || formData.TypeOfProperty || ""}
                  onChange={handleChange}
                />
                <datalist id="TypeofProperty">
                  <option value="Flat"></option>
                  <option value="Bungalow"></option>
                  <option value="Row House"></option>
                  <option value="Duplex"></option>
                  <option value="Shop"></option>
                  <option value="Godown"></option>
                  <option value="Office"></option>
                  <option value="Industrial"></option>
                  <option value="Plot"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="buildingType">Building type:</label>
                <input
                  autoComplete="off"
                  list="BuildingTypeList"
                  name="buildingType"
                  id="buildingType"
                  value={formData.buildingType || formData.BuildingType || ""}
                  onChange={handleChange}
                />
                <datalist id="BuildingTypeList">
                  <option value="Flat"></option>
                  <option value="Bungalow"></option>
                  <option value="Row House"></option>
                  <option value="Duplex"></option>
                  <option value="Shop"></option>
                  <option value="Godown"></option>
                  <option value="Office"></option>
                  <option value="Industrial"></option>
                  <option value="Plot"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="dateOfSiteVisit">Date of Site Visit :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="dateOfSiteVisit"
                  id="dateOfSiteVisit"
                  value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="Streetonwhichpropertyislocated">
                  Location of the Property :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="Streetonwhichpropertyislocated"
                  id="Streetonwhichpropertyislocated"
                  value={formData.streetonwhichpropertyislocated || formData.Streetonwhichpropertyislocated || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DistanceFromMainMarket">
                  Proximity to Civic Amenities Within 3kms:
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DistanceFromMainMarket"
                  id="DistanceFromMainMarket"
                  value={formData.distanceFromMainMarket || formData.DistanceFromMainMarket || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ClassOfLocality">Locality for Neighborhood :</label>
                <input
                  autoComplete="off"
                  list="Class of Locality"
                  name="ClassOfLocality"
                  id="ClassOfLocality"
                  value={formData.classOfLocality || formData.ClassOfLocality || ""}
                  onChange={handleChange}
                />
                <datalist id="Class of Locality">
                  <option value="High-end Class"></option>
                  <option value="Upper-Mid-end Class"></option>
                  <option value="Mid-end Class"></option>
                  <option value="Lower Class"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="PropertyUsage">Actual Property Usage :</label>
                <input
                  autoComplete="off"
                  list="PropertyUsageList"
                  name="PropertyUsage"
                  id="PropertyUsage"
                  value={formData.propertyUsage || formData.PropertyUsage || ""}
                  onChange={handleChange}
                />
                <datalist id="PropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="OccupancyDetails">Occupancy Details :</label>
                <input
                  autoComplete="off"
                  list="OccupancyDetailsList"
                  name="OccupancyDetails"
                  id="OccupancyDetails"
                  value={formData.occupancyDetails || formData.OccupancyDetails || ""}
                  onChange={handleChange}
                />
                <datalist id="OccupancyDetailsList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="ApprovedPropertyUsage">Approved Property Usages :</label>
                <input
                  autoComplete="off"
                  list="ApprovedPropertyUsageList"
                  name="ApprovedPropertyUsage"
                  id="ApprovedPropertyUsage"
                  value={formData.approvedPropertyUsage || formData.ApprovedPropertyUsage || ""}
                  onChange={handleChange}
                />
                <datalist id="ApprovedPropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Shop">Shop</option>
                  <option value="Gowdown">Gowdown</option>
                  <option value="Office">Office</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="TypeOfStructure">Type of Construction :</label>
                <input
                  autoComplete="off"
                  list="Type of Structure"
                  name="TypeOfStructure"
                  id="TypeOfStructure"
                  value={formData.typeOfStructure || formData.TypeOfStructure || ""}
                  onChange={handleChange}
                />
                <datalist id="Type of Structure">
                  <option value="RCC"></option>
                  <option value="Load Bearing"></option>
                  <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="NoOfFloors">No of floor :</label>
                <input
                  autoComplete="off"
                  list="NoOfFloors"
                  name="NoOfFloors"
                  id="NoOfFloors"
                  value={formData.noOfFloors || formData.NoOfFloors || ""}
                  onChange={handleChange}
                />
                <datalist id="NoOfFloors">
                  <option value="Ground + one">Ground + one</option>
                  <option value="Ground + two">Ground + two</option>
                  <option value="Ground + Three">Ground + Three</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="LocatedOnFloor">Status of Property :</label>
                <input
                  autoComplete="off"
                  type="number"
                  name="LocatedOnFloor"
                  id="LocatedOnFloor"
                  value={formData.locatedOnFloor || formData.LocatedOnFloor || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="AnyRiskOfDemolition">
                  Whether Property falls within Demolition List :
                </label>
                <input
                  autoComplete="off"
                  list="Any risk of Demolition"
                  name="AnyRiskOfDemolition"
                  id="AnyRiskOfDemolition"
                  value={formData.anyRiskOfDemolition || formData.AnyRiskOfDemolition || ""}
                  onChange={handleChange}
                />
                <datalist id="Any risk of Demolition">
                  <option value="Low"></option>
                  <option value="High"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="requestFrom">Comments:</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="requestFrom"
                  id="requestFrom"
                  value={formData.requestFrom || formData.RequestFrom || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="transactionType">No of units per floor :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="transactionType"
                  id="transactionType"
                  value={formData.transactionType || formData.TransactionType || ""}
                  onChange={handleChange}
                />
              </div>

              <h3>DISTANCE OF SUBJECT PROPERTY FROM MOJAR TRANSPORTATION MODES:</h3>

              <div className="form-group">
                <label htmlFor="DistanceFromRailwayStation">
                  Railway Station (In km's) :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DistanceFromRailwayStation"
                  id="DistanceFromRailwayStation"
                  value={formData.distanceFromRailwayStation || formData.DistanceFromRailwayStation || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DistanceFromAirport">Airport (In km's) :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DistanceFromAirport"
                  id="DistanceFromAirport"
                  value={formData.distanceFromAirport || formData.DistanceFromAirport || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DistanceFromBusStop">Bus Station (In km's) :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DistanceFromBusStop"
                  id="DistanceFromBusStop"
                  value={formData.distanceFromBusStop || formData.DistanceFromBusStop || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="Latitude">Latitude :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="Latitude"
                  id="Latitude"
                  value={formData.latitude || formData.Latitude || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="Longitude">Longitude :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="Longitude"
                  id="Longitude"
                  value={formData.longitude || formData.Longitude || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 3: Boundaries */}
          {currentPage === 3 && (
            <>
              <div className="demarcation-section">
                <div className={styles.colwidth}>
                  <label>Particulars</label> </div>  
                <div className="form-group">
                  <label htmlFor="northAsPerDoc">North :</label>
                  <label>As per Documents/Plan</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="northAsPerDoc"
                    id="northAsPerDoc"
                    placeholder=""
                    className={styles.input}
                    value={formData.northAsPerDoc || formData.NorthAsPerDoc || ""}
                    onChange={handleChange}
                  />
                  <label>Actual at site</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="northActualSite"
                    placeholder=""
                    className={styles.input}
                    value={formData.northActualSite || formData.NorthActualSite || ""}
                    onChange={handleChange}
                  />
                </div>
                 
                <div className="form-group">
                  <label htmlFor="southAsPerDoc">South:</label>
                  <label>As per Documents/Plan</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="southAsPerDoc"
                    id="southAsPerDoc"
                    placeholder=""
                    className={styles.input}
                    value={formData.southAsPerDoc || formData.SouthAsPerDoc || ""}
                    onChange={handleChange}
                  />
                  <label>Actual at site</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="southActualSite"
                    placeholder=""
                    className={styles.input}
                    value={formData.southActualSite || formData.SouthActualSite || ""}
                    onChange={handleChange}
                  />
                </div>
              
                <div className="form-group">
                  <label htmlFor="eastAsPerDoc">East:</label>
                   <label>As per Documents/Plan</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="eastAsPerDoc"
                    id="eastAsPerDoc"
                    placeholder=""
                    className={styles.input}
                    value={formData.eastAsPerDoc || formData.EastAsPerDoc || ""}
                    onChange={handleChange}
                  />
                  <label>Actual at site</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="eastActualSite"
                    placeholder=""
                    className={styles.input}
                    value={formData.eastActualSite || formData.EastActualSite || ""}
                    onChange={handleChange}
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="westAsPerDoc">West:</label>
                  <label>As per Documents/Plan</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="westAsPerDoc"
                    id="westAsPerDoc"
                    placeholder=""
                    className={styles.input}
                    value={formData.westAsPerDoc || formData.WestAsPerDoc || ""}
                    onChange={handleChange}
                  />
                  <label>Actual at site</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="westActualSite"
                    placeholder=""
                    className={styles.input}
                    value={formData.westActualSite || formData.WestActualSite || ""}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </>
          )}

          {/* PAGE 4: Area & Accommodation */}
          {currentPage === 4 && (
            <>
              <lable>Structural Details :</lable>

              <div className="form-group">
                <label htmlFor="ExternalFinishing">Quality of Construction :</label>
                <input
                  autoComplete="off"
                  list="ExternalFinishingList"
                  name="ExternalFinishing"
                  id="ExternalFinishing"
                  value={formData.externalFinishing || formData.ExternalFinishing || ""}
                  onChange={handleChange}
                />
                <datalist id="ExternalFinishingList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="RoofConstruction">Nature of Building :</label>
                <input
                  autoComplete="off"
                  list="Roof Construction"
                  name="RoofConstruction"
                  id="RoofConstruction"
                  value={formData.roofConstruction || formData.RoofConstruction || ""}
                  onChange={handleChange}
                />
                <datalist id="Roof Construction">
                  <option value="RCC"></option>
                  <option value="Load Bearing"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="RoofConstructionType">Roof Construction :</label>
                <input
                  autoComplete="off"
                  list="RoofConstructionTypeList"
                  name="RoofConstructionType"
                  id="RoofConstructionType"
                  value={formData.roofConstructionType || formData.RoofConstructionType || ""}
                  onChange={handleChange}
                />
                <datalist id="RoofConstructionTypeList">
                  <option value="RCC"></option>
                  <option value="Load Bearing"></option>
                  <option value="Under-Construction"></option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="MaintenanceOfProperty">Maintenance of Property :</label>
                <input
                  autoComplete="off"
                  list="MaintenanceOfPropertyList"
                  name="MaintenanceOfProperty"
                  id="MaintenanceOfProperty"
                  value={formData.maintenanceOfProperty || formData.MaintenanceOfProperty || ""}
                  onChange={handleChange}
                />
                <datalist id="MaintenanceOfPropertyList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="PresentAge">Present Age of the property in yrs :</label>
                <input
                  autoComplete="off"
                  type="number"
                  name="PresentAge"
                  id="PresentAge"
                  value={formData.presentAge || formData.PresentAge || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="FuturePhysicalLife">Residual Age of th Property:</label>
                <input
                  autoComplete="off"
                  type="number"
                  name="FuturePhysicalLife"
                  id="FuturePhysicalLife"
                  value={formData.futurePhysicalLife || formData.FuturePhysicalLife || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="requestedFrom">Year of Construction :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="requestedFrom"
                  id="requestedFrom"
                  value={formData.requestedFrom || formData.RequestedFrom || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="TypesOfFlooring">Types of flooring :</label>
                <input
                  autoComplete="off"
                  list="TypesOfFlooringList"
                  name="TypesOfFlooring"
                  id="TypesOfFlooring"
                  value={formData.typesOfFlooring || formData.TypesOfFlooring || ""}
                  onChange={handleChange}
                />
                <datalist id="TypesOfFlooringList">
                  <option value="Vitrified">Vitrified</option>
                  <option value="Granite">Granite</option>
                  <option value="Marble">Marble</option>
                  <option value="Italian Marble Flooring">Italian Marble Flooring</option>
                  <option value="Mosaic tile">Mosaic tile</option>
                  <option value="Kota">Kota</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="Finishing">Finishing :</label>
                <input
                  autoComplete="off"
                  list="FinishingList"
                  name="Finishing"
                  id="Finishing"
                  value={formData.finishing || formData.Finishing || ""}
                  onChange={handleChange}
                />
                <datalist id="FinishingList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="DoorsAndWindows">Doors and Windows :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DoorsAndWindows"
                  id="DoorsAndWindows"
                  value={formData.doorsAndWindows || formData.DoorsAndWindows || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="FloorWishUsage">Floor wish usage (On site) :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="FloorWishUsage"
                  id="FloorWishUsage"
                  value={formData.floorWishUsage || formData.FloorWishUsage || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="SpecialAmenities">Amenities Provided :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="SpecialAmenities"
                  id="SpecialAmenities"
                  value={formData.specialAmenities || formData.SpecialAmenities || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DetailsOfEncroachment">Details of Encroachment :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="DetailsOfEncroachment"
                  id="DetailsOfEncroachment"
                  value={formData.detailsOfEncroachment || formData.DetailsOfEncroachment || ""}
                  onChange={handleChange}
                />
              </div>

              <h3>Valuation :</h3>
              <lable>Area Details :</lable>

              <div className="valuation-section">
                <div className={styles.colwidth}>
                  <lable>Particulers</lable> 
                </div>

                <div className="form-group">
                  <label>Land</label>
                  <lable> Land As Per Document Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="landAsPerDocument"
                    placeholder=""
                    className={styles.input}
                    value={formData.landAsPerDocument || formData.LandAsPerDocument || ""}
                    onChange={handleChange}
                  />
                  <lable> Land As Per Actual Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="landAsPerActual"
                    placeholder=""
                    className={styles.input}
                    value={formData.landAsPerActual || formData.LandAsPerActual || ""}
                    onChange={handleChange}
                  />
                  <lable> Land Area Consider</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="landAreaConsider"
                    placeholder=""
                    className={styles.input}
                    value={formData.landAreaConsider || formData.LandAreaConsider || ""}
                    onChange={handleChange}
                  />
                  <lable> Land rate as per Sq.Ft. In</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="landRatePerSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.landRatePerSqFt || formData.LandRatePerSqFt || ""}
                    onChange={handleChange}
                  />
                  <lable>Total Value In Rs</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="landTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.landTotalValue || formData.LandTotalValue || ""}
                    onChange={handleChange}
                  />
                </div>

                <h3>Build Up Construction :</h3>
                <label>Particulars :</label>

                <div className="form-group">
                  <label>Ground Floor Area :</label>
                    <label>Ground Floor Area As Per Document Sq.Ft :</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="groundFloorAsPerDocument"
                    placeholder=""
                    className={styles.input}
                    value={formData.groundFloorAsPerDocument || formData.GroundFloorAsPerDocument || ""}
                    onChange={handleChange}
                  />
                  <lable> Ground Floor As Per Actual Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="groundFloorAsPerActual"
                    placeholder=""
                    className={styles.input}
                    value={formData.groundFloorAsPerActual || formData.GroundFloorAsPerActual || ""}
                    onChange={handleChange}
                  />
                  <lable> Ground Floor Area Consider</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="groundFloorAreaConsider"
                    placeholder=""
                    className={styles.input}
                    value={formData.groundFloorAreaConsider || formData.GroundFloorAreaConsider || ""}
                    onChange={handleChange}
                  />
                   <lable> Ground Floor rate as per Sq.Ft. In</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="groundFloorRatePerSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.groundFloorRatePerSqFt || formData.GroundFloorRatePerSqFt || ""}
                    onChange={handleChange}
                  />
                  <lable> Ground Floor Total Value In Rs</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="groundFloorTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.groundFloorTotalValue || formData.GroundFloorTotalValue || ""}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>FIRST FLOOR :</label>
                    <label>First Floor Area As Per Document Sq.Ft :</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="firstFloorAsPerDocument"
                    placeholder=""
                    className={styles.input}
                    value={formData.firstFloorAsPerDocument || formData.FirstFloorAsPerDocument || ""}
                    onChange={handleChange}
                  />
                  <lable> First Floor As Per Actual Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="firstFloorAsPerActual"
                    placeholder=""
                    className={styles.input}
                    value={formData.firstFloorAsPerActual || formData.FirstFloorAsPerActual || ""}
                    onChange={handleChange}
                  />
                  <lable> First Floor Area Consider</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="firstFloorAreaConsider"
                    placeholder=""
                    className={styles.input}
                    value={formData.firstFloorAreaConsider || formData.FirstFloorAreaConsider || ""}
                    onChange={handleChange}
                  />
                  <lable> First Floor rate as per Sq.Ft. In</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="firstFloorRatePerSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.firstFloorRatePerSqFt || formData.FirstFloorRatePerSqFt || ""}
                    onChange={handleChange}
                  />
                  <lable> First Floor Total Value In Rs</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="firstFloorTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.firstFloorTotalValue || formData.FirstFloorTotalValue || ""}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>SECOND FLOOR :</label>
                    <label>Second Floor Area As Per Document Sq.Ft :</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="secondFloorAsPerDocument"
                    placeholder=""
                    className={styles.input}
                    value={formData.secondFloorAsPerDocument || formData.SecondFloorAsPerDocument || ""}
                    onChange={handleChange}
                  />
                  <lable> Second Floor As Per Actual Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="secondFloorAsPerActual"
                    placeholder=""
                    className={styles.input}
                    value={formData.secondFloorAsPerActual || formData.SecondFloorAsPerActual || ""}
                    onChange={handleChange}
                  />
                  <lable> Second Floor Area Consider</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="secondFloorAreaConsider"
                    placeholder=""
                    className={styles.input}
                    value={formData.secondFloorAreaConsider || formData.SecondFloorAreaConsider || ""}
                    onChange={handleChange}
                  />
                  <lable> Second Floor rate as per Sq.Ft. In</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="secondFloorRatePerSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.secondFloorRatePerSqFt || formData.SecondFloorRatePerSqFt || ""}
                    onChange={handleChange}
                  />
                  <lable> Second Floor Total Value In Rs</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="secondFloorTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.secondFloorTotalValue || formData.SecondFloorTotalValue || ""}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>THIRD FLOOR :</label>
                    <label>Third Floor Area As Per Document Sq.Ft :</label>
                  <input
                    autoComplete="off"
                    type="text"
                    name="thirdFloorAsPerDocument"
                    placeholder=""
                    className={styles.input}
                    value={formData.thirdFloorAsPerDocument || formData.ThirdFloorAsPerDocument || ""}
                    onChange={handleChange}
                  />
                  <lable> Third Floor As Per Actual Sq.Ft</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="thirdFloorAsPerActual"
                    placeholder=""
                    className={styles.input}
                    value={formData.thirdFloorAsPerActual || formData.ThirdFloorAsPerActual || ""}
                    onChange={handleChange}
                  />
                  <lable> Third Floor Area Consider</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="thirdFloorAreaConsider"
                    placeholder=""
                    className={styles.input}
                    value={formData.thirdFloorAreaConsider || formData.ThirdFloorAreaConsider || ""}
                    onChange={handleChange}
                  />
                  <lable> Third Floor rate as per Sq.Ft. In</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="thirdFloorRatePerSqFt"
                    placeholder=""
                    className={styles.input}
                    value={formData.thirdFloorRatePerSqFt || formData.ThirdFloorRatePerSqFt || ""}
                    onChange={handleChange}
                  /><lable> Third Floor Total Value In Rs</lable>
                  <input
                    autoComplete="off"
                    type="text"
                    name="thirdFloorTotalValue"
                    placeholder=""
                    className={styles.input}
                    value={formData.thirdFloorTotalValue || formData.ThirdFloorTotalValue || ""}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="totalConstruction">Total Constructions :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="totalConstruction"
                  id="totalConstruction"
                  placeholder=""
                  className={styles.input}
                  value={formData.totalConstruction || formData.TotalConstruction || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 5: Building Approvals */}
          {currentPage === 5 && (
            <>
              <h3>Building Approvals & Related Documents :</h3>

              <div className="form-group">
                <label htmlFor="LayoutplanDetails">Layout plan Details :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="LayoutplanDetails"
                  id="LayoutplanDetails"
                  value={formData.layoutplanDetails || formData.LayoutplanDetails || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="OtherDocuments">Sale Deed Number :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="OtherDocuments"
                  id="OtherDocuments"
                  value={formData.otherDocuments || formData.OtherDocuments || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ConstructionPermissionDetails">
                  Construction Permission Details :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="ConstructionPermissionDetails"
                  id="ConstructionPermissionDetails"
                  value={formData.constructionPermissionDetails || formData.ConstructionPermissionDetails || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ValuationApproach">Valuation Approach :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="ValuationApproach"
                  id="ValuationApproach"
                  value={formData.valuationApproach || formData.ValuationApproach || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="CommencementCertificate">
                  Date of Commencement of Construction :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="CommencementCertificate"
                  id="CommencementCertificate"
                  value={formData.commencementCertificate || formData.CommencementCertificate || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="SpecifyTheDeviation">Specify the Deviation :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="SpecifyTheDeviation"
                  id="SpecifyTheDeviation"
                  value={formData.specifyTheDeviation || formData.SpecifyTheDeviation || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="BuildingSanctionApprovedPlanDetails">
                  Building sanction/Approved Plan Details :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="BuildingSanctionApprovedPlanDetails"
                  id="BuildingSanctionApprovedPlanDetails"
                  value={formData.buildingSanctionApprovedPlanDetails || formData.BuildingSanctionApprovedPlanDetails || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="CompletionCertificate">
                  Any Deviation in Construction :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="CompletionCertificate"
                  id="CompletionCertificate"
                  value={formData.completionCertificate || formData.CompletionCertificate || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 6: Property Valuation */}
          {currentPage === 6 && (
            <>
              <h3>AMENITIES DETAILS :</h3>

              <div className="form-group">
                <label htmlFor="SpecialAmenities">Amenities name :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="SpecialAmenities"
                  id="SpecialAmenities"
                  value={formData.specialAmenities || formData.SpecialAmenities || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="AdditionalCosts">Amenities values :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="AdditionalCosts"
                  id="AdditionalCosts"
                  value={formData.additionalCosts || formData.AdditionalCosts || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="SpecialAmenities2">Amenities name :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="SpecialAmenities2"
                  id="SpecialAmenities2"
                  value={formData.specialAmenities2 || formData.SpecialAmenities2 || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="AdditionalCosts2">Amenities values :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="AdditionalCosts2"
                  id="AdditionalCosts2"
                  value={formData.additionalCosts2 || formData.AdditionalCosts2 || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="SpecialAmenities3">Amenities name :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="SpecialAmenities3"
                  id="SpecialAmenities3"
                  value={formData.specialAmenities3 || formData.SpecialAmenities3 || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="AdditionalCosts3">Amenities values :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="AdditionalCosts3"
                  id="AdditionalCosts3"
                  value={formData.additionalCosts3 || formData.AdditionalCosts3 || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="TotalAmenitiesValue">Total Amenities value :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="TotalAmenitiesValue"
                  id="TotalAmenitiesValue"
                  value={formData.totalAmenitiesValue || formData.TotalAmenitiesValue || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="TotalFairMarketValues">Total Estimate Value :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="TotalFairMarketValues"
                  id="TotalFairMarketValues"
                  value={formData.totalFairMarketValues || formData.TotalFairMarketValues || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ValuationRemark">Remark :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="ValuationRemark"
                  id="ValuationRemark"
                  value={formData.valuationRemark || formData.ValuationRemark || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 8: Stage of Construction */}
          {currentPage === 8 && (
            <>
              <h3>CONSTRUCTION STAGE :</h3>

              <div className="form-group">
                <label htmlFor="RecommendedConstructionValue">Stage of Construction :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="RecommendedConstructionValue"
                  id="RecommendedConstructionValue"
                  value={formData.recommendedConstructionValue || formData.RecommendedConstructionValue || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="PercentageCompletion">Percentage Completed :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="PercentageCompletion"
                  id="PercentageCompletion"
                  value={formData.percentageCompletion || formData.PercentageCompletion || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="FSIAsPerLaw">FSI as Per Law :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="FSIAsPerLaw"
                  id="FSIAsPerLaw"
                  value={formData.fsiAsPerLaw || formData.FSIAsPerLaw || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="ActualFSI">Actual FSI :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="ActualFSI"
                  id="ActualFSI"
                  value={formData.actualFSI || formData.ActualFSI || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="AdditionalConstruction">
                  Additional Construction at Site (in %) :
                </label>
                <input
                  autoComplete="off"
                  type="text"
                  name="AdditionalConstruction"
                  id="AdditionalConstruction"
                  value={formData.additionalConstruction || formData.AdditionalConstruction || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 9: Guideline & Distress Value */}
          {currentPage === 9 && (
            <>
              <div className="form-group">
                <label htmlFor="TotalRealizableValue">Distress Sale Value :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="TotalRealizableValue"
                  id="TotalRealizableValue"
                  value={formData.totalRealizableValue || formData.TotalRealizableValue || ""}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="TotalGuidelineValue">Total Guideline Value :</label>
                <input
                  autoComplete="off"
                  type="text"
                  name="TotalGuidelineValue"
                  id="TotalGuidelineValue"
                  value={formData.totalGuidelineValue || formData.TotalGuidelineValue || ""}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 10: Remarks/Observations */}
          {currentPage === 10 && (
            <>
              <h3>GENERAL REMARKS :</h3>

              <div className="form-group">
                <label htmlFor="Remark1">Remark 1 :</label>
                <input
                  autoComplete="off"
                  type="text"
                  id="Remark1"
                  name="remark1"
                  list="Remark1List"
                  value={formData.remark1 || formData.Remark1 || ""}
                  onChange={handleChange}
                />
                <datalist id="Remark1List">
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area" />
                  <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="Remark2">Remark 2 :</label>
                <input
                  autoComplete="off"
                  type="text"
                  id="Remark2"
                  name="remark2"
                  list="Remark2List"
                  value={formData.remark2 || formData.Remark2 || ""}
                  onChange={handleChange}
                />
                <datalist id="Remark2List">
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft , Sanction Plan , index II,Commencement Certificate , Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="Remark3">Remark 3 :</label>
                <input
                  autoComplete="off"
                  type="text"
                  id="Remark3"
                  name="remark3"
                  list="Remark3List"
                  value={formData.remark3 || formData.Remark3 || ""}
                  onChange={handleChange}
                />
                <datalist id="Remark3List">
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="Remark4">Remark 4 :</label>
                <input
                  autoComplete="off"
                  type="text"
                  id="Remark4"
                  name="remark4"
                  list="Remark4List"
                  value={formData.remark4 || formData.Remark4 || ""}
                  onChange={handleChange}
                />
                <datalist id="Remark4List">
                  <option value="" />
                  <option value="Address - " />
                  <option value="" />
                  <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
              </div>

              <div className="form-group">
                <label htmlFor="Remark5">Remark 5 :</label>
                <input
                  autoComplete="off"
                  type="text"
                  id="Remark5"
                  name="remark5"
                  list="Remark5List"
                  value={formData.remark5 || formData.Remark5 || ""}
                  onChange={handleChange}
                />
                <datalist id="Remark5List">
                  <option value="" />
                  <option value="Address - " />
                  <option value="Area " />
                  <option value="Report released on the basis of Sale Deed Draft,Sanction Plan,index II,Commencement Certificate,Approvedn Drawing plan" />
                  <option value="Unit number,Name plate and society board is not displayed on site.Property is identified  through Person met at the site" />
                </datalist>
              </div>
            </>
          )}

          {/* PAGE 11: Declaration */}
          {currentPage === 11 && (
            <>
              <div className="form-group declaration-section">
                <label>Declartion :</label>
                <p>
                  (1) i/We hereby declare that Our Representive{" "}
                  <span>
                    <input
                      autoComplete="off"
                      type="text"
                      name="representativeName"
                      placeholder=""
                      className={styles.input}
                      value={formData.representativeName || formData.RepresentativeName || ""}
                      onChange={handleChange}
                    />
                  </span>{" "}
                  Physically Inspected the property.
                  <br />
                  (2) We have no direct or indirect interest in the unit valued.
                  <br />
                  the information furnished above is true and correct to the best of our
                  Knowledge and belif and takes into account information and our document
                  submitted or shown to us by the client.the client is free to obtain other
                  independant opninons on the same.
                  <br />
                  (3) No Responsibility Is taken for any False Statement,Misrepresentation or
                  Submission Made in the Documents Submitted or for Fraudulent Documents
                  Submitted bye the borrower/representative/developer/institute.
                  <br />
                  (4) Market Value/Fair Market Value is derived In this Report by considering
                  All Attributes In the Locality Which adeversely affects the Markeability. of
                  the property and value is Derived Basis on Banks/FI Policies and Norms.
                  <br />
                  (5) This report is released soley for intended Banks/FI,and the content of
                  this report is confidential in the nature and for internal use only.The
                  recipient of this report should not disclose this report to any external
                  party and should be strictly used for lending/investing purposes.
                  <br />
                  (6) Legal aspects are beyond the scope of this valuation exercise.
                  <br />
                  (7) Valuation Approach:Market Approach of valuation has been adopted for
                  finding out the fair market value of the subject property.
                </p>
              </div>
            </>
          )}

          {/* PAGE 12: Photo Uploads */}
          {currentPage === 12 && (
            <>
              <h3>Satellite Map :</h3>
              <label htmlFor="satelliteMap">Upload photo satelite map</label>
              <br />
              <input
                type="file"
                id="satelliteMap"
                className={styles.fileInput}
                name="satelliteMap"
                accept="image/*"
                onChange={(e) => handleImageChange("satelliteMap", e)}
              />
              {(formData.satelliteMap || formData.SatelliteMap) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.satelliteMap || formData.SatelliteMap}
                    alt="Satellite Map Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}

              <h4>PHOTOGRAPHS OF PROPERTY</h4>
              <label htmlFor="hall">Upload photo Hall</label>
              <br />
              <input
                type="file"
                id="hall"
                className={styles.fileInput}
                name="hall"
                accept="image/*"
                onChange={(e) => handleImageChange("hall", e)}
              />
              {(formData.hall || formData.Hall) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.hall || formData.Hall}
                    alt="Hall Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="kitchen">Upload photo Kichen :</label>
              <br />
              <input
                type="file"
                id="kitchen"
                className={styles.fileInput}
                name="kitchen"
                accept="image/*"
                onChange={(e) => handleImageChange("kitchen", e)}
              />
              {(formData.kitchen || formData.Kitchen) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.kitchen || formData.Kitchen}
                    alt="Kitchen Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="bedroom">Upload photo Bedroom :</label>
              <br />
              <input
                type="file"
                id="bedroom"
                className={styles.fileInput}
                name="bedroom"
                accept="image/*"
                onChange={(e) => handleImageChange("bedroom", e)}
              />
              {(formData.bedroom || formData.Bedroom) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.bedroom || formData.Bedroom}
                    alt="Bedroom Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="otherRoom">Upload photo other room :</label>
              <br />
              <input
                type="file"
                id="otherRoom"
                className={styles.fileInput}
                name="otherRoom"
                accept="image/*"
                onChange={(e) => handleImageChange("otherRoom", e)}
              />
              {(formData.otherRoom || formData.OtherRoom) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.otherRoom || formData.OtherRoom}
                    alt="Other Room Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="otherPhoto">Upload photo other photo :</label>
              <br />
              <input
                type="file"
                id="otherPhoto"
                className={styles.fileInput}
                name="otherPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("otherPhoto", e)}
              />
              {(formData.otherPhoto || formData.OtherPhoto) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.otherPhoto || formData.OtherPhoto}
                    alt="Other Photo Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="externalPhoto">Upload photo external photo :</label>
              <br />
              <input
                type="file"
                id="externalPhoto"
                className={styles.fileInput}
                name="externalPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("externalPhoto", e)}
              />
              {(formData.externalPhoto || formData.ExternalPhoto) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.externalPhoto || formData.ExternalPhoto}
                    alt="External Photo Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />
              <label htmlFor="frontSite">Upload photo front site :</label>
              <br />
              <input
                type="file"
                id="frontSite"
                className={styles.fileInput}
                name="frontSite"
                accept="image/*"
                onChange={(e) => handleImageChange("frontSite", e)}
              />
              {(formData.frontSite || formData.FrontSite) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.frontSite || formData.FrontSite}
                    alt="Front Site Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="roadSite">Upload photo road site :</label>
              <br />
              <input
                type="file"
                id="roadSite"
                className={styles.fileInput}
                name="roadSite"
                accept="image/*"
                onChange={(e) => handleImageChange("roadSite", e)}
              />
              {(formData.roadSite || formData.RoadSite) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.roadSite || formData.RoadSite}
                    alt="Road Site Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label>
              <br />
              <input
                type="file"
                id="selfieWithProperty"
                name="selfieWithProperty"
                accept="image/*"
                className={styles.fileInput}
                onChange={(e) => handleImageChange("selfieWithProperty", e)}
              />
              {(formData.selfieWithProperty || formData.SelfieWithProperty) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.selfieWithProperty || formData.SelfieWithProperty}
                    alt="Selfie with Property Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

              <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label>
              <br />
              <input
                type="file"
                id="selfieWithPerson"
                className={styles.fileInput}
                name="selfieWithPerson"
                accept="image/*"
                onChange={(e) => handleImageChange("selfieWithPerson", e)}
              />
              {(formData.selfieWithPerson || formData.SelfieWithPerson) && (
                <div className={styles.imagePreview}>
                  <img
                    src={formData.selfieWithPerson || formData.SelfieWithPerson}
                    alt="Selfie with Person Preview"
                    className={styles.previewImage}
                  />
                </div>
              )}
              <br />

            </>
          )}

        </div>
        {/* End of Page Content */}

        {/* Navigation Buttons */}
        <div className={styles.navigationButtons}>
          <button
            type="button"
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className={`${styles.navBtn} ${styles.prevBtn}`}
          >
            ← Previous
          </button>

          <div className={styles.submitRow}>
            <button
              type="button"
              className={styles.saveDraftBtn}
              onClick={handleSaveDraft}
              disabled={isSaving || isUploading}
            >
              {isSaving ? "Saving..." : "Save Draft"}
            </button>
            {currentPage === totalPages && (
              <button
                type="submit"
                className={styles.submitBtn}
                disabled={isUploading || isSaving}
              >
                {isUploading ? "Submitting..." : "Submit"}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className={`${styles.navBtn} ${styles.nextBtn}`}
          >
            Next →
          </button>
        </div>

        {saveMessage && (
          <div className={styles.saveMessage}>
            {saveMessage}
          </div>
        )}

      </form>

    </div>
  );
}


