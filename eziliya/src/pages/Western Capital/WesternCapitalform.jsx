import React, { useState, useEffect } from 'react';
import styles from '../../components/au small finance/Ausmallfinanceform.module.css';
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

export default function WesternCapitalform() {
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
    { page: 4, title: 'Property Details', section: 'Property Details' },
    { page: 5, title: 'Building Approvals', section: 'approvals' },
    { page: 6, title: 'Area & Accommodation Details', section: 'Area & Accommodation Details' },
    { page: 7, title: 'Property Valuation', section: 'Property Valuation' },
    { page: 8, title: 'Stage of Construction', section: 'construction' },
    { page: 9, title: 'Construction Details', section: 'Construction Details' },
    { page: 10, title: 'SURROUNDING DEVELOPMENT / HABITATION', section: 'SURROUNDING DEVELOPMENT / HABITATION' },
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

              <label htmlFor="bankName">Bank Name :</label><br />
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
                <option value="Western Capital">Western Capital</option>
                <option value="Other">Other</option>
              </datalist><br />

              <label htmlFor="loanAmount">Loan Amount (₹) :</label><br />
              <input type='number' name='loanAmount' id="loanAmount" className={styles.input} value={formData.loanAmount || formData.LoanAmount || ''} onChange={handleChange} placeholder="Enter loan amount" /><br />
                     {/* Reference & Release Date */}
              <div className="form-group">
                <label htmlFor="proposalIdApplicationNo">REF NO :</label>
                <input
                  type="text"
                  name="proposalIdApplicationNo"
                  id="proposalIdApplicationNo"
                  className={styles.input}
                  value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="dateOfReportRelease">Date of Report release :</label>
                <input
                  type="text"
                  name="dateOfReportRelease"
                  id="dateOfReportRelease"
                  className={styles.input}
                  value={formData.dateOfReportRelease || formData.DateOfReportRelease || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="nameOfvaluationAgency">Valuer Name :</label>
                <input
                  list="Name of valuation Agency"
                  name="nameOfvaluationAgency"
                  id="nameOfvaluationAgency"
                  className={styles.input}
                  value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || formData.NameOfValuationAgency || ''}
                  onChange={handleChange}
                />
                <datalist id="Name of valuation Agency">
                  <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL" />
                </datalist>
              </div>
              <div className="form-group">
                <label htmlFor="branchNameId"> Name of the Finance :</label>
                <input
                  type="text"
                  name="branchNameId"
                  id="branchNameId"
                  className={styles.input}
                  value={formData.branchNameId || formData.BranchNameId || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="applicationNo">Application No. :</label>
                <input
                  type="text"
                  name="proposalIdApplicationNo"
                  id="applicationNo"
                  className={styles.input}
                  value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                  onChange={handleChange}
                />
              </div>


            </>
          )}

          {/* PAGE 2: Basic Details */}
          {currentPage === 2 && (
            <>
              <div className="form-group">
                <label htmlFor="applicantsName"> Customer’s name [loan applicant] :</label>
                <input
                  type="text"
                  name="applicantsName"
                  id="applicantsName"
                  className={styles.input}
                  value={formData.applicantsName || formData.ApplicantsName || ''}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="coApplicantsName"> Co - applicant Name:</label>
                <input
                  type="text"
                  name="coApplicantsName"
                  id="coApplicantsName"
                  className={styles.input}
                  value={formData.coApplicantsName || formData.CoApplicantsName || ''}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="currentOwnerSellerName"> Name of Current Owner/Seller :</label>
                <input
                  type="text"
                  name="currentOwnerSellerName"
                  id="currentOwnerSellerName"
                  className={styles.input}
                  value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="addressAsPerActualSite"> Complete property address :</label>
                <input
                  type="text"
                  name="addressAsPerActualSite"
                  id="addressAsPerActualSite"
                  className={styles.input}
                  value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
                  onChange={handleChange}
                />
              </div>


              <div className="form-group">
                <label htmlFor="Pincode">Pincode :</label>
                <input
                  type="number"
                  name="Pincode"
                  id="Pincode"
                  className={styles.input}
                  value={formData.Pincode || formData.pincode || ''}
                  onChange={handleChange}
                />
              </div>


              <div className="form-group">
                <label htmlFor="addressAsPerLegalDocuments">Legal   address :</label>
                <input
                  type="text"
                  name="addressAsPerLegalDocuments"
                  id="addressAsPerLegalDocuments"
                  className={styles.input}
                  value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ''}
                  onChange={handleChange}
                />
              </div>


              <div className="form-group">
                <label htmlFor="NearestLandmark"> Nearest Landmark :</label>
                <input
                  type="text"
                  name="NearestLandmark"
                  id="NearestLandmark"
                  className={styles.input}
                  value={formData.NearestLandmark || formData.nearestLandmark || ''}
                  onChange={handleChange}
                />
              </div>


              <div className="form-group">
                <label htmlFor="DistanceFromBusStop"> Distance from Bus Stop(KM) :</label>
                <input
                  type="text"
                  name="DistanceFromBusStop"
                  id="DistanceFromBusStop"
                  className={styles.input}
                  value={formData.DistanceFromBusStop || formData.distanceFromBusStop || ''}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="DistanceFromRailwayStation">Distance from Railway Station(KM) :</label>
                <input
                  type="text"
                  name="DistanceFromRailwayStation"
                  id="DistanceFromRailwayStation"
                  className={styles.input}
                  value={formData.DistanceFromRailwayStation || formData.distanceFromRailwayStation || ''}
                  onChange={handleChange}
                />
              </div>


              <div className="form-group">
                <label htmlFor="ClassOfLocality">Class of Locality :</label>
                <input
                  list="Class of Locality"
                  name="ClassOfLocality"
                  id="ClassOfLocality"
                  className={styles.input}
                  value={formData.ClassOfLocality || formData.classOfLocality || ''}
                  onChange={handleChange}
                />
                <datalist id="Class of Locality">
                  <option value="High-end Class" />
                  <option value="Upper-Mid-end Class" />
                  <option value="Mid-end Class" />
                  <option value="Lower Class" />
                </datalist>
              </div>


              <div className="form-group">
                <label htmlFor="valuationType"> Valuation: Whether fresh / revaluation / periodic valuation</label>
                <input
                  list="valuationTypeList"
                  name="valuationType"
                  id="valuationType"
                  className={styles.input}
                  value={formData.valuationType || formData.ValuationType || ''}
                  onChange={handleChange}
                />
                <datalist id="valuationTypeList">
                  <option value="fresh" />
                  <option value="revaluation" />
                  <option value="periodic valuation" />
                </datalist>
              </div>


              {/* Point 12 */}
              <div className="form-group">
                <span>12.</span>
                <label htmlFor="dateOfSiteVisit">Date :</label>
                <input
                  type="text"
                  name="dateOfSiteVisit"
                  id="dateOfSiteVisit"
                  className={styles.input}
                  value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 13 */}
              <div >
                <span>13.</span>
                <label htmlFor="InfrastructureInthearea">Infrastructure in the area :</label>
                <input
                  list="InfrastructureInAreaList"
                  name="InfrastructureInArea"
                  id="InfrastructureInthearea"
                  className={styles.input}
                  value={formData.InfrastructureInArea || formData.infrastructureInArea || ''}
                  onChange={handleChange}
                />
                <datalist id="InfrastructureInAreaList">
                  <option value="Average" />
                  <option value="Fair" />
                  <option value="Good" />
                  <option value="Very Good" />
                  <option value="Under Developed" />
                </datalist>
              </div>
            </>
          )}

          {/* PAGE 3: Boundaries */}
          {currentPage === 3 && (
            <>
              {/* Point 14 */}
              <div className={styles.fieldGroup}>
                <span>14.</span>

                <div className={styles.gridRow}>
                  <lable>Direction</lable>
                  <span>As per site visit</span>
                  <span>As per Four Boundary Certificate</span>
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="North">North</label>
                  <label htmlFor="North">As per site visit</label>
                  <input
                    type="text"
                    name="North"
                    id="North"
                    className={styles.input}
                    value={formData.North || formData.north || ''}
                    onChange={handleChange}
                  />
                  <lable>Document</lable>
                  <input
                    type="text"
                    name="NorthCert"
                    id="NorthCert"
                    className={styles.input}
                    value={formData.NorthCert || formData.northCert || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="South">South</label>
                  <label htmlFor="South">As per site visit</label>
                  <input
                    type="text"
                    name="South"
                    id="South"
                    className={styles.input}
                    value={formData.South || formData.south || ''}
                    onChange={handleChange}
                  />
                  <lable>Document</lable>
                  <input
                    type="text"
                    name="SouthCert"
                    id="SouthCert"
                    className={styles.input}
                    value={formData.SouthCert || formData.southCert || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="East">East</label>
                  <label htmlFor="East">As per site visit</label>
                  <input
                    type="text"
                    name="East"
                    id="East"
                    className={styles.input}
                    value={formData.East || formData.east || ''}
                    onChange={handleChange}
                  />
                  <lable>Document</lable>
                  <input
                    type="text"
                    name="EastCert"
                    id="EastCert"
                    className={styles.input}
                    value={formData.EastCert || formData.eastCert || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="West">West</label>
                  <label htmlFor="West">As per site visit</label>
                  <input
                    type="text"
                    name="West"
                    id="West"
                    className={styles.input}
                    value={formData.West || formData.west || ''}
                    onChange={handleChange}
                  />
                  <lable>Document</lable>
                  <input
                    type="text"
                    name="WestCert"
                    id="WestCert"
                    className={styles.input}
                    value={formData.WestCert || formData.westCert || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
              <div className={styles.fieldGroup}>
                <span>15.</span>
                <label htmlFor="BoundariesMatching">
                  Does the boundaries at site match, as mentioned in documentation? :
                </label>
                <input
                  list="BoundariesMatchingList"
                  type="text"
                  name="BoundariesMatching"
                  id="BoundariesMatching"
                  className={styles.input}
                  value={formData.BoundariesMatching || formData.boundariesMatching || ''}
                  onChange={handleChange}
                />
                <datalist id="BoundariesMatchingList">
                  <option value="Yes" />
                  <option value="No" />
                </datalist>
              </div>
            </>
          )}

          {/* PAGE 4: Property Details */}
          {currentPage === 4 && (
            <>
              {/* Point 16 */}
              <div className={styles.fieldGroup}>
                <span>16.</span>
                <label htmlFor="statusHolding">
                  Status of the land/flat: freehold / leased / development authority :
                </label>
                <input
                  list="StatusHoldingList"
                  name="statusHolding"
                  id="statusHolding"
                  className={styles.input}
                  value={formData.statusHolding || formData.StatusHolding || ''}
                  onChange={handleChange}
                />
                <datalist id="StatusHoldingList">
                  <option value="Free Hold" />
                  <option value="Lease Holding" />
                  <option value="development authority" />
                </datalist>
              </div>

              {/* Point 17 */}
              <div className={styles.fieldGroup}>
                <span>17.</span>
                <label htmlFor="typeOfProperty">Type of Property :</label>
                <input
                  list="TypeOfPropertyList"
                  name="typeOfProperty"
                  id="typeOfProperty"
                  className={styles.input}
                  value={formData.typeOfProperty || formData.TypeOfProperty || ''}
                  onChange={handleChange}
                />
                <datalist id="TypeOfPropertyList">
                  <option value="Flat" />
                  <option value="Bungalow" />
                  <option value="Row House" />
                  <option value="Duplex" />
                  <option value="Shop" />
                  <option value="Godown" />
                  <option value="Office" />
                  <option value="Industrial" />
                  <option value="Plot" />
                  <option value="Under-Construction" />
                </datalist>
              </div>

              {/* Point 18 */}
              <div className={styles.fieldGroup}>
                <span>18.</span>
                <label htmlFor="PropertyUsage">Approved usages of property :</label>
                <input
                  list="PropertyUsageList"
                  name="PropertyUsage"
                  id="PropertyUsage"
                  className={styles.input}
                  value={formData.PropertyUsage || formData.propertyUsage || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Agricultural">Agricultural</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                  <option value="mixed">mixed</option>
                </datalist>
              </div>

              {/* Point 19 */}
              <div className={styles.fieldGroup}>
                <span>19.</span>
                <label htmlFor="ActualPropertyUsage">Actual usage of the property :</label>
                <input
                  list="ActualPropertyUsageList"
                  name="ActualPropertyUsage"
                  id="ActualPropertyUsage"
                  className={styles.input}
                  value={formData.ActualPropertyUsage || formData.actualPropertyUsage || ''}
                  onChange={handleChange}
                />
                <datalist id="ActualPropertyUsageList">
                  <option value="Residential">Residential</option>
                  <option value="Agricultural">Agricultural</option>
                  <option value="Industrial">Industrial</option>
                  <option value="Plot">Plot</option>
                  <option value="Commercial">Commercial</option>
                  <option value="mixed">mixed</option>
                </datalist>
              </div>

              {/* Point 20 */}
              <div className={styles.fieldGroup}>
                <span>20.</span>
                <label htmlFor="TypeOfStructure">Type of Structure :</label>
                <input
                  list="TypeOfStructureList"
                  name="TypeOfStructure"
                  id="TypeOfStructure"
                  className={styles.input}
                  value={formData.TypeOfStructure || formData.typeOfStructure || ''}
                  onChange={handleChange}
                />
                <datalist id="TypeOfStructureList">
                  <option value="RCC" />
                  <option value="Load Bearing" />
                  <option value="Aluform Shuttering" />
                </datalist>
              </div>

              {/* Point 21 */}
              <div className={styles.fieldGroup}>
                <span>21.</span>
                <label htmlFor="OccupationStatus">Occupation Status :</label>
                <input
                  list="OccupationStatusList"
                  name="OccupationStatus"
                  id="OccupationStatus"
                  className={styles.input}
                  value={formData.OccupationStatus || formData.occupationStatus || ''}
                  onChange={handleChange}
                />
                <datalist id="OccupationStatusList">
                  <option value="Seller" />
                  <option value="Self-Occupied" />
                  <option value="Rented" />
                  <option value="Vacant" />
                  <option value="Under-Construction" />
                </datalist>
              </div>

              {/* Point 22 */}
              <div className={styles.fieldGroup}>
                <span>22.</span>
                <label htmlFor="unitDetails">Unit details: (no. of rooms, hall, pantry & toilet) :</label>
                <input
                  type="text"
                  name="unitDetails"
                  id="unitDetails"
                  className={styles.input}
                  value={formData.unitDetails || formData.UnitDetails || ''}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 5: Building Approvals & Related Documents */}
          {currentPage === 5 && (
            <>
              <div><label>Building Approvals & Related Documents :</label></div>
              {/* Point 23 */}
              <div className={styles.fieldGroup}>
                <lable>Approval details:</lable>
                <label htmlFor="LayoutplanDetails">Layout approval No. :</label>
                <input
                  type="text"
                  name="LayoutplanDetails"
                  id="LayoutplanDetails"
                  className={styles.input}
                  value={formData.LayoutplanDetails || formData.layoutplanDetails || ''}
                  onChange={handleChange}
                />

                <label htmlFor="BuildingSanctionApprovedPlanDetails">
                  Copy of sanctioned plan provided. Plan No. :
                </label>
                <input
                  type="text"
                  name="BuildingSanctionApprovedPlanDetails"
                  id="BuildingSanctionApprovedPlanDetails"
                  className={styles.input}
                  value={
                    formData.BuildingSanctionApprovedPlanDetails ||
                    formData.buildingSanctionApprovedPlanDetails ||
                    ''
                  }
                  onChange={handleChange}
                />

                <label htmlFor="transactionType">Jurisdiction/ Local Municipal body :</label>
                <input
                  type="text"
                  name="transactionType"
                  id="transactionType"
                  className={styles.input}
                  value={formData.transactionType || formData.TransactionType || ''}
                  onChange={handleChange}
                />

                <label htmlFor="mainLocality">LOCATION TYPE :</label>
                <input
                  list="LocalityList"
                  name="mainLocality"
                  id="mainLocality"
                  className={styles.input}
                  value={formData.mainLocality || formData.MainLocality || ''}
                  onChange={handleChange}
                />
                <datalist id="LocalityList">
                  <option value="URBAN" />
                  <option value="RURAL" />
                </datalist>

                <label htmlFor="copyOfDeedNo">Copy of deed provided. Deed No :</label>
                <input
                  type="text"
                  name="copyOfDeedNo"
                  id="copyOfDeedNo"
                  className={styles.input}
                  value={formData.copyOfDeedNo || formData.CopyOfDeedNo || ''}
                  onChange={handleChange}
                />

                <label htmlFor="CommencementCertificate">Copy of Commencement Certificate :</label>
                <input
                  type="text"
                  name="CommencementCertificate"
                  id="CommencementCertificate"
                  className={styles.input}
                  value={formData.CommencementCertificate || formData.commencementCertificate || ''}
                  onChange={handleChange}
                />

                <label htmlFor="CompletionCertificate">
                  Occupancy Certificate / Completion Certificate :
                </label>
                <input
                  type="text"
                  name="CompletionCertificate"
                  id="CompletionCertificate"
                  className={styles.input}
                  value={formData.CompletionCertificate || formData.completionCertificate || ''}
                  onChange={handleChange}
                />

                <label htmlFor="documentsProvided">List of document verification for :</label>
                <input
                  type="text"
                  name="documentsProvided"
                  id="documentsProvided"
                  className={styles.input}
                  value={formData.documentsProvided || formData.DocumentsProvided || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 24 */}
              <div className={styles.fieldGroup}>
                <label htmlFor="deliveryAgency">Construction details :</label>
                <input
                  type="text"
                  name="deliveryAgency"
                  id="deliveryAgency"
                  className={styles.input}
                  value={formData.deliveryAgency || formData.DeliveryAgency || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 25 */}
              <div className={styles.fieldGroup}>
                <label htmlFor="perFloorUnits">Per Floor Units :</label>
                <input
                  type="text"
                  name="perFloorUnits"
                  id="perFloorUnits"
                  className={styles.input}
                  value={formData.perFloorUnits || formData.PerFloorUnits || ''}
                  onChange={handleChange}
                />
              </div>
                {/* Point 26 */} 
                <div className={styles.subField}>
                  <label htmlFor="PresentAge">Present life:</label>
                  <input
                    type="number"
                    name="PresentAge"
                    id="PresentAge"
                    className={styles.input}
                    value={formData.PresentAge || formData.presentAge || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.subField}>
                  <label htmlFor="FuturePhysicalLife">Residual Life :</label>
                  <input
                    type="number"
                    name="FuturePhysicalLife"
                    id="FuturePhysicalLife"
                    className={styles.input}
                    value={formData.FuturePhysicalLife || formData.futurePhysicalLife || ''}
                    onChange={handleChange}
                  />
                </div>
            </>
          )}

          {/* PAGE 6: Area & Accommodation Details */}
          {currentPage === 6 && (
            <>
              {/* Point 27 */}
              <div className={styles.fieldGroup}>
                <div className={styles.gridRow}>
                  <span>Area Type</span>
                  <span>As per Agreement</span>
                  <span>As per Measurement</span>
                  <span>As per Approved plan</span>
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="landAreaAgreement">Land Area</label>
                  <label htmlFor="landAreaAgreement"> Land Area As per Agreement</label>
                  <input
                    type="text"
                    name="landAreaAgreement"
                    id="landAreaAgreement"
                    className={styles.input}
                    value={formData.landAreaAgreement || formData.LandAreaAgreement || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="landAreaAgreement"> Land Area As per Measurement</label>
                  <input
                    type="text"
                    name="landAreaMeasurement"
                    id="landAreaMeasurement"
                    className={styles.input}
                    value={formData.landAreaMeasurement || formData.LandAreaMeasurement || ''}
                    onChange={handleChange}
                  />
                 <label htmlFor="landAreaAgreement"> Land Area As per Approved plan</label>
                  <input
                    type="text"
                    name="landAreaApproved"
                    id="landAreaApproved"
                    className={styles.input}
                    value={formData.landAreaApproved || formData.LandAreaApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="totalAreaAgreement">Total Area</label>
                  <label htmlFor="landAreaAgreement"> Total Area As per Agreement</label>
                  <input
                    type="text"
                    name="totalAreaAgreement"
                    id="totalAreaAgreement"
                    className={styles.input}
                    value={formData.totalAreaAgreement || formData.TotalAreaAgreement || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="landAreaAgreement"> Total Area As per Measurement</label>
                  <input
                    type="text"
                    name="totalAreaMeasurement"
                    id="totalAreaMeasurement"
                    className={styles.input}
                    value={formData.totalAreaMeasurement || formData.TotalAreaMeasurement || ''}
                    onChange={handleChange}
                  />
                  <label htmlFor="landAreaAgreement"> Total Area As per Approved plan</label>
                  <input
                    type="text"
                    name="totalAreaApproved"
                    id="totalAreaApproved"
                    className={styles.input}
                    value={formData.totalAreaApproved || formData.TotalAreaApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.subField}>
                  <label htmlFor="RateRangeofinthelocality(RSpersq.ft.)">
                    LAND RATE RANGE :
                  </label>
                  <input
                    type="text"
                    name="RateRangeofinthelocality(RSpersq.ft.)"
                    id="RateRangeofinthelocality(RSpersq.ft.)"
                    className={styles.input}
                    value={
                      formData['RateRangeofinthelocality(RSpersq.ft.)'] ||
                      formData.RateRangeofinthelocality ||
                      formData.rateRangeofinthelocality ||
                      ''
                    }
                    onChange={handleChange}
                  />
                </div>
              </div>
              {/* Point 28 */}

              <div className={styles.gridRow}>
                <span>Floor level build up area</span>
                <span>As per Agreement</span>
                <span>As per Measurement</span>
                <span>As per Approved plan</span>
              </div>

              <div className={styles.gridRow}>          
                <lable>Floor level build up area</lable>
                   <label htmlFor="groundFloorAgreement">Ground Floor build up area</label>
                 <lable> Ground Floor build up area As per Agreement</lable>
                <input
                  type="text"
                  name="groundFloorAgreement"
                  id="groundFloorAgreement"
                  className={styles.input}
                  value={formData.groundFloorAgreement || formData.GroundFloorAgreement || ''}
                  onChange={handleChange}
                />
                <lable> Ground Floor build up area As per Measurement</lable>
                <input
                  type="text"
                  name="groundFloorMeasurement"
                  id="groundFloorMeasurement"
                  className={styles.input}
                  value={formData.groundFloorMeasurement || formData.GroundFloorMeasurement || ''}
                  onChange={handleChange}
                />
                <lable> Ground Floor build up area As per Approved plan</lable>
                <input
                  type="text"
                  name="groundFloorApproved"
                  id="groundFloorApproved"
                  className={styles.input}
                  value={formData.groundFloorApproved || formData.GroundFloorApproved || ''}
                  onChange={handleChange}
                />
              </div>


              <div >
                {/* Point 28 (Continued) */}
                

                <div className={styles.gridRow}>
                  <label htmlFor="firstFloorAgreement">First Floor build up area</label>
                  <lable> First Floor build up area As per Agreement</lable>
                  <input
                    type="text"
                    name="firstFloorAgreement"
                    id="firstFloorAgreement"
                    className={styles.input}
                    value={formData.firstFloorAgreement || formData.FirstFloorAgreement || ''}
                    onChange={handleChange}
                  />
                  <lable> First Floor build up area As per Measurement</lable>
                  <input
                    type="text"
                    name="firstFloorMeasurement"
                    id="firstFloorMeasurement"
                    className={styles.input}
                    value={formData.firstFloorMeasurement || formData.FirstFloorMeasurement || ''}
                    onChange={handleChange}
                  />
                  <lable> First Floor build up area As per Approved plan</lable>
                  <input
                    type="text"
                    name="firstFloorApproved"
                    id="firstFloorApproved"
                    className={styles.input}
                    value={formData.firstFloorApproved || formData.FirstFloorApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="secondFloorAgreement">Second Floor build up area</label>
                  <lable> Second Floor build up area As per Agreement</lable>
                  <input
                    type="text"
                    name="secondFloorAgreement"
                    id="secondFloorAgreement"
                    className={styles.input}
                    value={formData.secondFloorAgreement || formData.SecondFloorAgreement || ''}
                    onChange={handleChange}
                  />
                  <lable> Second Floor build up area As per Measurement</lable>
                  <input
                    type="text"
                    name="secondFloorMeasurement"
                    id="secondFloorMeasurement"
                    className={styles.input}
                    value={formData.secondFloorMeasurement || formData.SecondFloorMeasurement || ''}
                    onChange={handleChange}
                  />
                  <lable> Second Floor build up area As per Approved plan</lable>
                  <input
                    type="text"
                    name="secondFloorApproved"
                    id="secondFloorApproved"
                    className={styles.input}
                    value={formData.secondFloorApproved || formData.SecondFloorApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="thirdFloorAgreement">Third Floor build up area</label>
                  <lable>As per Agreement</lable>
                  <input
                    type="text"
                    name="thirdFloorAgreement"
                    id="thirdFloorAgreement"
                    className={styles.input}
                    value={formData.thirdFloorAgreement || formData.ThirdFloorAgreement || ''}
                    onChange={handleChange}
                  />
                  <lable>As per Measurement</lable>
                  <input
                    type="text"
                    name="thirdFloorMeasurement"
                    id="thirdFloorMeasurement"
                    className={styles.input}
                    value={formData.thirdFloorMeasurement || formData.ThirdFloorMeasurement || ''}
                    onChange={handleChange}
                  />
                  <lable>As per Approved plan</lable>
                  <input
                    type="text"
                    name="thirdFloorApproved"
                    id="thirdFloorApproved"
                    className={styles.input}
                    value={formData.thirdFloorApproved || formData.ThirdFloorApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="totalBuiltUpAgreement">
                    TOTAL Built‐Up Area / S. Built-Up Area
                  </label>
                  <lable> Third Floor build up area As per Agreement</lable>
                  <input
                    type="text"
                    name="totalBuiltUpAgreement"
                    id="totalBuiltUpAgreement"
                    className={styles.input}
                    value={formData.totalBuiltUpAgreement || formData.TotalBuiltUpAgreement || ''}
                    onChange={handleChange}
                  />
                  <lable> Third Floor build up area As per Measurement</lable>
                  <input
                    type="text"
                    name="totalBuiltUpMeasurement"
                    id="totalBuiltUpMeasurement"
                    className={styles.input}
                    value={formData.totalBuiltUpMeasurement || formData.TotalBuiltUpMeasurement || ''}
                    onChange={handleChange}
                  />
                  <lable> Third Floor build up area As per Approved plan</lable>
                  <input
                    type="text"
                    name="totalBuiltUpApproved"
                    id="totalBuiltUpApproved"
                    className={styles.input}
                    value={formData.totalBuiltUpApproved || formData.TotalBuiltUpApproved || ''}
                    onChange={handleChange}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="carpetAreaAgreement">Carpet up area</label>
                  <lable> Carpet up area As per Agreement</lable>
                  <input
                    type="text"
                    name="carpetAreaAgreement"
                    id="carpetAreaAgreement"
                    className={styles.input}
                    value={formData.carpetAreaAgreement || formData.CarpetAreaAgreement || ''}
                    onChange={handleChange}
                  />
                  <lable> Carpet up area As per Measurement</lable>
                  <input
                    type="text"
                    name="carpetAreaMeasurement"
                    id="carpetAreaMeasurement"
                    className={styles.input}
                    value={formData.carpetAreaMeasurement || formData.CarpetAreaMeasurement || ''}
                    onChange={handleChange}
                  />
                  <lable> Carpet up area As per Approved plan</lable>
                  <input
                    type="text"
                    name="carpetAreaApproved"
                    id="carpetAreaApproved"
                    className={styles.input}
                    value={formData.carpetAreaApproved || formData.CarpetAreaApproved || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </>)}

          {/* PAGE 7: Property Valuation (Independent House/Bungalow) */}
          {currentPage === 7 && (
            <>
              {/* Point 29 */}
              <div className={styles.fieldGroup}>
               

                <div className={styles.gridRow}>
                  <span>Particulars</span>
                  <span>Area</span>
                  <span>Rate</span>
                  <span>Amount</span>
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_Land_Area">Land Area</label>
                  <input
                    type="text"
                    name="LT_Land_Area"
                    id="LT_Land_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.LT_Land_Area || formData.lt_Land_Area || ''}
                    onChange={handleChange}
                  />
                  <lable>Rate</lable>
                  <input
                    type="text"
                    name="LT_Land_Rate"
                    id="LT_Land_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.LT_Land_Rate || formData.lt_Land_Rate || ''}
                    onChange={handleChange}
                  /><lable>Amount</lable>
                  <input
                    type="text"
                    name="LT_Land_Amt"
                    id="LT_Land_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_Land_Amt || formData.lt_Land_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_GF_Area">Built up area GF</label>
                  <label htmlFor="LT_Land_Area"> Area</label>
                  <input
                    type="text"
                    name="LT_GF_Area"
                    id="LT_GF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.LT_GF_Area || formData.lt_GF_Area || ''}
                    onChange={handleChange}
                  /> <lable>Rate</lable>
                  <input
                    type="text"
                    name="LT_GF_Rate"
                    id="LT_GF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.LT_GF_Rate || formData.lt_GF_Rate || ''}
                    onChange={handleChange}
                  />
                  <lable>Amount</lable>
                  <input
                    type="text"
                    name="LT_GF_Amt"
                    id="LT_GF_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_GF_Amt || formData.lt_GF_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_FF_Area">Built up area FF</label>
                  <label htmlFor="LT_Land_Area"> Area</label>
                  <input
                    type="text"
                    name="LT_FF_Area"
                    id="LT_FF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.LT_FF_Area || formData.lt_FF_Area || ''}
                    onChange={handleChange}
                  /> <lable>Rate</lable>
                  <input
                    type="text"
                    name="LT_FF_Rate"
                    id="LT_FF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.LT_FF_Rate || formData.lt_FF_Rate || ''}
                    onChange={handleChange}
                  />
                  <lable>Amount</lable>
                  <input
                    type="text"
                    name="LT_FF_Amt"
                    id="LT_FF_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_FF_Amt || formData.lt_FF_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_SF_Area">Built up area SF</label>
                  <label htmlFor="LT_Land_Area"> Area</label>
                  <input
                    type="text"
                    name="LT_SF_Area"
                    id="LT_SF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.LT_SF_Area || formData.lt_SF_Area || ''}
                    onChange={handleChange}
                  />
                   <lable>Rate</lable>
                  <input
                    type="text"
                    name="LT_SF_Rate"
                    id="LT_SF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.LT_SF_Rate || formData.lt_SF_Rate || ''}
                    onChange={handleChange}
                  />
                  <lable>Amount</lable>
                  <input
                    type="text"
                    name="LT_SF_Amt"
                    id="LT_SF_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_SF_Amt || formData.lt_SF_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_TF_Area">Built up area TF</label>
                  <label htmlFor="LT_Land_Area"> Area</label>
                  <input
                    type="text"
                    name="LT_TF_Area"
                    id="LT_TF_Area"
                    placeholder="Area"
                    className={styles.input}
                    value={formData.LT_TF_Area || formData.lt_TF_Area || ''}
                    onChange={handleChange}
                  />
                   <lable>Rate</lable>
                  <input
                    type="text"
                    name="LT_TF_Rate"
                    id="LT_TF_Rate"
                    placeholder="Rate"
                    className={styles.input}
                    value={formData.LT_TF_Rate || formData.lt_TF_Rate || ''}
                    onChange={handleChange}
                  />
                  <lable>Amount</lable>
                  <input
                    type="text"
                    name="LT_TF_Amt"
                    id="LT_TF_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_TF_Amt || formData.lt_TF_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                  />
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="LT_Total_Amt">Total</label>
                 
                  <span />
                  <span />
                  <input
                    type="text"
                    name="LT_Total_Amt"
                    id="LT_Total_Amt"
                    placeholder="Auto"
                    className={styles.input}
                    value={formData.LT_Total_Amt || formData.lt_Total_Amt || ''}
                    readOnly
                    style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }}
                  />
                </div>
              </div>
            </>
          )}
          {/* PAGE 8: Stage of Construction */}
          {currentPage === 8 && (
            <>
              {/* Point 30 */}
              <div className={styles.fieldGroup}>
                <span>30.</span>
                <label htmlFor="PercentageCompletion">Progress of work :</label>
                <input
                  type="text"
                  name="PercentageCompletion"
                  id="PercentageCompletion"
                  className={styles.input}
                  value={formData.PercentageCompletion || formData.percentageCompletion || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 31 */}
              <div className={styles.fieldGroup}>
                <span>31.</span>
                <label htmlFor="RecommendedConstructionValue">Recommendation -</label>
                <input
                  type="text"
                  name="RecommendedConstructionValue"
                  id="RecommendedConstructionValue"
                  className={styles.input}
                  value={formData.RecommendedConstructionValue || formData.recommendedConstructionValue || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 32 */}
              <div className={styles.fieldGroup}>
                <span>32.</span>
                <label htmlFor="TotalForcedDistressedValuePresent">Present Market Value :</label>
                <input
                  type="text"
                  name="TotalForcedDistressedValuePresent"
                  id="TotalForcedDistressedValuePresent"
                  className={styles.input}
                  value={
                    formData.TotalForcedDistressedValuePresent ||
                    formData.totalForcedDistressedValuePresent ||
                    ''
                  }
                  onChange={handleChange}
                />
              </div>
              {/* Point 33 */}
              <div className={styles.fieldGroup}>
                <span>33.</span>
                <label htmlFor="TotalFairMarketValues">
                  Fair Market Value (FMV) of the property based on completion (100%):
                </label>
                <input
                  type="text"
                  name="TotalFairMarketValues"
                  id="TotalFairMarketValues"
                  className={styles.input}
                  value={formData.TotalFairMarketValues || formData.totalFairMarketValues || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 34 */}
              <div className={styles.fieldGroup}>
                <span>34.</span>
                <label htmlFor="LT_Distress80">Distress sale value (80% Of FMV):</label>
                <input
                  type="text"
                  name="LT_Distress80"
                  id="LT_Distress80"
                  className={styles.input}
                  value={formData.LT_Distress80 || formData.lt_Distress80 || ''}
                  readOnly
                  style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }}
                />
              </div>

              {/* Point 35 */}
              <div className={styles.fieldGroup}>
                <span>35.</span>
                <label htmlFor="LT_Realizable90">Realizable value (90% Of FMV):</label>
                <input
                  type="text"
                  name="LT_Realizable90"
                  id="LT_Realizable90"
                  className={styles.input}
                  value={formData.LT_Realizable90 || formData.lt_Realizable90 || ''}
                  readOnly
                  style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }}
                />
              </div>

              {/* Point 36 */}
              <div className={styles.fieldGroup}>
                <span>36.</span>
                <label htmlFor="projectCommencementDate">
                  Date of project commencement & date of expected project completion :
                </label>
                <input
                  type="text"
                  name="projectCommencementDate"
                  id="projectCommencementDate"
                  className={styles.input}
                  value={formData.projectCommencementDate || formData.ProjectCommencementDate || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 37 */}
              <div className={styles.fieldGroup}>
                <span>37.</span>
                <label htmlFor="expectedProjectCost">
                  Expected cost of the project (41 + 44a) :
                </label>
                <input
                  type="text"
                  name="expectedProjectCost"
                  id="expectedProjectCost"
                  className={styles.input}
                  value={formData.expectedProjectCost || formData.ExpectedProjectCost || ''}
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* PAGE 9: Construction Details */}
          {currentPage === 9 && (
            <>
              {/* Point 38 */}
              <div className={styles.fieldGroup}>
                <span>38.</span>
                <label htmlFor="ExternalFinishing">
                  Remarks on construction: (Good / Average / Bad) :
                </label>
                <input
                  list="ExternalFinishingList"
                  name="ExternalFinishing"
                  id="ExternalFinishing"
                  className={styles.input}
                  value={formData.ExternalFinishing || formData.externalFinishing || ''}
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

              {/* Point 39 */}
              <div className={styles.fieldGroup}>
                <span>39.</span>
                <label htmlFor="PropertyIdentifiable">
                  Compliances with sanction plan: (Yes / No) :
                </label>
                <input
                  list="PropertyIdentifiableList"
                  name="PropertyIdentifiable"
                  id="PropertyIdentifiable"
                  className={styles.input}
                  value={formData.PropertyIdentifiable || formData.propertyIdentifiable || ''}
                  onChange={handleChange}
                />
                <datalist id="PropertyIdentifiableList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </datalist>
              </div>

              {/* Point 40 */}
              <div className={styles.fieldGroup}>
                <span>40.</span>
                <label htmlFor="QualityOfConstruction">
                  Quality of construction: (Good / AVERAGE / Bad) :
                </label>
                <input
                  list="QualityOfConstructionList"
                  name="QualityOfConstruction"
                  id="QualityOfConstruction"
                  className={styles.input}
                  value={formData.QualityOfConstruction || formData.qualityOfConstruction || ''}
                  onChange={handleChange}
                />
                <datalist id="QualityOfConstructionList">
                  <option value="Average">Average</option>
                  <option value="Fair">Fair</option>
                  <option value="Good">Good</option>
                  <option value="Very Good">Very Good</option>
                  <option value="Under-Construction">Under-Construction</option>
                </datalist>
              </div>

              {/* Point 41 */}
              <div className={styles.fieldGroup}>
                <span>41.</span>
                <label htmlFor="ConstructionAsPerPlan">
                  Construction has been made as per Plan :
                </label>
                <input
                  list="ConstructionAsPerPlanList"
                  name="ConstructionAsPerPlan"
                  id="ConstructionAsPerPlan"
                  className={styles.input}
                  value={formData.ConstructionAsPerPlan || formData.constructionAsPerPlan || ''}
                  onChange={handleChange}
                />
                <datalist id="ConstructionAsPerPlanList">
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Not Provided">Not Provided</option>
                </datalist>
              </div>

              {/* Point 42 */}
              <div className={styles.fieldGroup}>
                <span>42.</span>
                <label htmlFor="MaintenanceOfProperty">Maintenance of the property :</label>
                <input
                  list="MaintenanceOfPropertyList"
                  name="MaintenanceOfProperty"
                  id="MaintenanceOfProperty"
                  className={styles.input}
                  value={formData.MaintenanceOfProperty || formData.maintenanceOfProperty || ''}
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

              {/* Point 43 */}
              <div className={styles.fieldGroup}>
                <span>43.</span>
                <h4>Progress of work</h4>

                {/* Row 1: Foundation & Construction as per Plan */}
                <div className={styles.gridRow}>
                  <label htmlFor="ProgressFoundation">Foundation:</label>
                  <input
                    list="ProgressList_Foundation"
                    name="ProgressFoundation"
                    id="ProgressFoundation"
                    className={styles.input}
                    value={formData.ProgressFoundation || formData.progressFoundation || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_Foundation">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>

                  <label htmlFor="ProgressFoundationPlan">
                    Construction has been made as per Plan:
                  </label>
                  <input
                    list="ProgressList_FoundationPlan"
                    name="ProgressFoundationPlan"
                    id="ProgressFoundationPlan"
                    className={styles.input}
                    value={formData.ProgressFoundationPlan || formData.progressFoundationPlan || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_FoundationPlan">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>

                {/* Row 2: Plinth & Doors/Windows */}
                <div className={styles.gridRow}>
                  <label htmlFor="ProgressPlinth">Plinth:</label>
                  <input
                    list="ProgressList_Plinth"
                    name="ProgressPlinth"
                    id="ProgressPlinth"
                    className={styles.input}
                    value={formData.ProgressPlinth || formData.progressPlinth || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_Plinth">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>

                  <label htmlFor="ProgressDoorsWindows">Doors & windows:</label>
                  <input
                    list="ProgressList_DoorsWindows"
                    name="ProgressDoorsWindows"
                    id="ProgressDoorsWindows"
                    className={styles.input}
                    value={formData.ProgressDoorsWindows || formData.progressDoorsWindows || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_DoorsWindows">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>

                {/* Row 3: RCC work & Electrical */}
                <div className={styles.gridRow}>
                  <label htmlFor="ProgressRCCWork">RCC work:</label>
                  <input
                    list="ProgressList_RCCWork"
                    name="ProgressRCCWork"
                    id="ProgressRCCWork"
                    className={styles.input}
                    value={formData.ProgressRCCWork || formData.progressRCCWork || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_RCCWork">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>

                  <label htmlFor="ProgressElectrical">Electrical:</label>
                  <input
                    list="ProgressList_Electrical"
                    name="ProgressElectrical"
                    id="ProgressElectrical"
                    className={styles.input}
                    value={formData.ProgressElectrical || formData.progressElectrical || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_Electrical">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>

                 <label htmlFor="ProgressPlumbing">Plumbing:</label>
                    <input
                      list="ProgressList_Plumbing"
                      name="ProgressPlumbing"
                      id="ProgressPlumbing"
                      className={styles.input}
                      value={formData.ProgressPlumbing || formData.progressPlumbing || ''}
                      onChange={handleChange}
                    />
                    <datalist id="ProgressList_Plumbing">
                      <option value="Completed">Completed</option>
                      <option value="InCompleted">In-Completed</option>
                    </datalist>
                  </div>

                {/* Sub-group: Brick Work, Plumbing & Sanitary */}
                <div className={styles.subGroup}>
                  <lable>Brick Work</lable>

                  <div className={styles.gridRow}>
                    <label htmlFor="ProgressBrickWorkInternal">Internal:</label>
                    <input
                      list="ProgressList_BrickInternal"
                      name="ProgressBrickWorkInternal"
                      id="ProgressBrickWorkInternal"
                      className={styles.input}
                      value={
                        formData.ProgressBrickWorkInternal || formData.progressBrickWorkInternal || ''
                      }
                      onChange={handleChange}
                    />
                    <datalist id="ProgressList_BrickInternal">
                      <option value="Completed">Completed</option>
                      <option value="InCompleted">In-Completed</option>
                    </datalist>

                   

                  <div className={styles.gridRow}>
                    <label htmlFor="ProgressBrickWorkExternal">External:</label>
                    <input
                      list="ProgressList_BrickExternal"
                      name="ProgressBrickWorkExternal"
                      id="ProgressBrickWorkExternal"
                      className={styles.input}
                      value={
                        formData.ProgressBrickWorkExternal || formData.progressBrickWorkExternal || ''
                      }
                      onChange={handleChange}
                    />
                    <datalist id="ProgressList_BrickExternal">
                      <option value="Completed">Completed</option>
                      <option value="InCompleted">In-Completed</option>
                    </datalist>

                    <label htmlFor="ProgressSanitary">Sanitary:</label>
                    <input
                      list="ProgressList_Sanitary"
                      name="ProgressSanitary"
                      id="ProgressSanitary"
                      className={styles.input}
                      value={formData.ProgressSanitary || formData.progressSanitary || ''}
                      onChange={handleChange}
                    />
                    <datalist id="ProgressList_Sanitary">
                      <option value="Completed">Completed</option>
                      <option value="InCompleted">In-Completed</option>
                    </datalist>
                  </div>
                </div>
              </div>
              {/* Sub-group: Plaster Work */}
              <div className={styles.subGroup}>
                <lable>Plaster Work</lable>

                <div className={styles.gridRow}>
                  <label htmlFor="ProgressPlasterInternal">Internal:</label>
                  <input
                    list="ProgressList_PlasterInternal"
                    name="ProgressPlasterInternal"
                    id="ProgressPlasterInternal"
                    className={styles.input}
                    value={formData.ProgressPlasterInternal || formData.progressPlasterInternal || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_PlasterInternal">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="ProgressPlasterExternal">External:</label>
                  <input
                    list="ProgressList_PlasterExternal"
                    name="ProgressPlasterExternal"
                    id="ProgressPlasterExternal"
                    className={styles.input}
                    value={formData.ProgressPlasterExternal || formData.progressPlasterExternal || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_PlasterExternal">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>
              </div>

              {/* Sub-group: Painting */}
              <div className={styles.subGroup}>
                <lable>Painting</lable>

                <div className={styles.gridRow}>
                  <label htmlFor="ProgressPaintingInternal">Internal:</label>
                  <input
                    list="ProgressList_PaintingInternal"
                    name="ProgressPaintingInternal"
                    id="ProgressPaintingInternal"
                    className={styles.input}
                    value={formData.ProgressPaintingInternal || formData.progressPaintingInternal || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_PaintingInternal">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>

                <div className={styles.gridRow}>
                  <label htmlFor="ProgressPaintingExternal">External:</label>
                  <input
                    list="ProgressList_PaintingExternal"
                    name="ProgressPaintingExternal"
                    id="ProgressPaintingExternal"
                    className={styles.input}
                    value={formData.ProgressPaintingExternal || formData.progressPaintingExternal || ''}
                    onChange={handleChange}
                  />
                  <datalist id="ProgressList_PaintingExternal">
                    <option value="Completed">Completed</option>
                    <option value="InCompleted">In-Completed</option>
                  </datalist>
                </div>
              </div></>
          )}

          {/* PAGE 10:SURROUNDING DEVELOPMENT / HABITATION   */}
          {currentPage === 10 && (
            <>


              {/* Point 44 */}
              <div className={styles.fieldGroup}>
                <span>44.</span>
                <label htmlFor="personMetAtSiteName">SURROUNDING DEVELOPMENT / HABITATION :</label>
                <input
                  type="text"
                  name="personMetAtSiteName"
                  id="personMetAtSiteName"
                  className={styles.input}
                  value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 45 */}
              <div className={styles.fieldGroup}>
                <span>45.</span>
                <div className={styles.gridRow}>
                  <label htmlFor="Latitude">Latitude :</label>
                  <input
                    type="text"
                    name="Latitude"
                    id="Latitude"
                    className={styles.input}
                    value={formData.Latitude || formData.latitude || ''}
                    onChange={handleChange}
                  />

                  <label htmlFor="Longitude">Longitude :</label>
                  <input
                    type="text"
                    name="Longitude"
                    id="Longitude"
                    className={styles.input}
                    value={formData.Longitude || formData.longitude || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Point 46 */}
              <div className={styles.fieldGroup}>
                <span>46.</span>
                <label htmlFor="requestedFrom">Name of Site Engineer :</label>
                <input
                  type="text"
                  name="requestedFrom"
                  id="requestedFrom"
                  className={styles.input}
                  value={formData.requestedFrom || formData.RequestedFrom || ''}
                  onChange={handleChange}
                />
              </div>

              {/* Point 47 */}
              <div className={styles.fieldGroup}>
                <span>47.</span>
                <lable>Whether the land & building is having free access</lable>

                <div className={styles.gridRow}>
                  <label htmlFor="TypeOfRoad">Type of Road :</label>
                  <input
                    list="TypeOfRoadList"
                    name="TypeOfRoad"
                    id="TypeOfRoad"
                    className={styles.input}
                    value={formData.TypeOfRoad || formData.typeOfRoad || ''}
                    onChange={handleChange}
                  />
                  <datalist id="TypeOfRoadList">
                    <option value="Concrete" />
                    <option value="Tar" />
                    <option value="WBM" />
                    <option value="Pandhan Road" />
                  </datalist>

                  <label htmlFor="WidthOfRoad">Width of Road : (Feet)</label>
                  <input
                    list="WidthOfRoadList"
                    name="WidthOfRoad"
                    id="WidthOfRoad"
                    className={styles.input}
                    value={formData.WidthOfRoad || formData.widthOfRoad || ''}
                    onChange={handleChange}
                  />
                  <datalist id="WidthOfRoadList">
                    <option value="5 feet" />
                    <option value="10 Feet" />
                    <option value="15 feet" />
                    <option value="20 feet" />
                  </datalist>
                </div>
              </div>

            </>
          )}

          {/* PAGE 10: Annexure-A */}
          {currentPage === 10 && (
            <>
              {/* Annexure-A */}
              <div className={styles.annexureSection}>
                <lable>ANNEXURE‐A</lable>
                <p>
                  <lable>DETAILS OF VALUATION AND VALUATION COMPUTATION INTRODUCTION:‐</lable>
                  <br />
                  Pursuant to the instructions received from the Manager{' '}
                  <input
                    type="text"
                    name="annexureManagerName"
                    placeholder=""
                    className={styles.inlineInput}
                    value={formData.annexureManagerName || formData.AnnexureManagerName || ''}
                    onChange={handleChange}
                  />{' '}
                  to ascertain ‘MARKET VALUE’ (MV) of the above property, in favor of and its
                  neighborhood area had been inspected on{' '}
                  <input
                    type="text"
                    name="annexureInspectionDate"
                    placeholder=""
                    className={styles.inlineInput}
                    value={formData.annexureInspectionDate || formData.AnnexureInspectionDate || ''}
                    onChange={handleChange}
                  />{' '}
                  and the property had been identified by us with the help of Contact person{' '}
                  <input
                    type="text"
                    name="annexureContactPerson"
                    placeholder=""
                    className={styles.inlineInput}
                    value={formData.annexureContactPerson || formData.AnnexureContactPerson || ''}
                    onChange={handleChange}
                  />
                </p>
              </div></>
          )}

          {/* PAGE 10: Remarks/Observations */}
          {currentPage === 10 && (
            <>

              {/* Remarks/Observation */}
              <div className={styles.remarksSection}>
                <lable>Remarks/Observation :</lable>

                <div className={styles.fieldGroup}>
                  <label htmlFor="Remark1">Remark 1 :</label>
                  <input
                    type="text"
                    id="Remark1"
                    name="remark1"
                    list="Remark1List"
                    className={styles.input}
                    value={formData.remark1 || formData.Remark1 || ''}
                    onChange={handleChange}
                  />
                  <datalist id="Remark1List">
                    <option value="Subjected property 2BHK Residential flat in floor No 2" />
                  </datalist>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="Remark2">Remark 2 :</label>
                  <input
                    type="text"
                    id="Remark2"
                    name="remark2"
                    list="Remark2List"
                    className={styles.input}
                    value={formData.remark2 || formData.Remark2 || ''}
                    onChange={handleChange}
                  />
                  <datalist id="Remark2List">
                    <option value="Address - " />
                  </datalist>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="Remark3">Remark 3 :</label>
                  <input
                    type="text"
                    id="Remark3"
                    name="remark3"
                    list="Remark3List"
                    className={styles.input}
                    value={formData.remark3 || formData.Remark3 || ''}
                    onChange={handleChange}
                  />
                  <datalist id="Remark3List">
                    <option value="Area " />
                  </datalist>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="Remark4">Remark 4 :</label>
                  <input
                    type="text"
                    id="Remark4"
                    name="remark4"
                    list="Remark4List"
                    className={styles.input}
                    value={formData.remark4 || formData.Remark4 || ''}
                    onChange={handleChange}
                  />
                  <datalist id="Remark4List">
                    <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,Commencement Certificate, Approved Drawing plan" />
                  </datalist>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="Remark5">Remark 5 :</label>
                  <input
                    type="text"
                    id="Remark5"
                    name="remark5"
                    list="Remark5List"
                    className={styles.input}
                    value={formData.remark5 || formData.Remark5 || ''}
                    onChange={handleChange}
                  />
                  <datalist id="Remark5List">
                    <option value="Unit number, Name plate and society board is not displayed on site. Property is identified through Person met at the site" />
                  </datalist>
                </div>
              </div>
            </>
          )}

          {/* PAGE 11: Declaration */}
          {currentPage === 11 && (
            <>

              {/* Declaration Section */}
              <div >
                <p>
                  I /We Hereby Declare That:
                  <br />
                  (A).The Information Furnished Above Is True To The Best Of My/Our Knowledge And Belief.
                  <br />
                  (B).Neither Me/We Nor My/Our Associate Have Any Director / Indirect Interest In The Advance Or Assets Valued
                  <br />
                  (C).I/We Are Neither Related To The Owner Of The Property Which Is Being Valued Nor The Officials Of The Branch From Which The Borrower Proposes To Mortgage. The Property Being Valued/ Already Mortgaged To The Branch.
                  <br />
                  (D).The property was physically inspected by me/us on{' '}
                  <input
                    type="text"
                    name="declarationInspectionDate"
                    id="declarationInspectionDate"
                    placeholder=""
                    className={styles.input}
                    value={
                      formData.declarationInspectionDate ||
                      formData.DeclarationInspectionDate ||
                      formData.dateOfSiteVisit ||
                      ''
                    }
                    onChange={handleChange}
                  />
                  .
                  <br />
                  (E).The title deed(s) of the property under valuation is available with the bank.
                  <br />
                  (F).The property is identified by us.
                  <br />
                  (G).This valuation is prepared without any prejudice or bias to any person or institution.
                  <br />
                  (H).This report is prepared based on available documents during my/our personal visit to the site and discussions made with the owner of the property.
                  <br />
                  (I).The legal aspects are not considered in this valuation.
                  <br />
                  (J).The value of land is taken into account by making due enquires in the locality and ascertaining the sales value of the Properties in the locality.
                  <br />
                  (K).Any additions/alterations made to the property after the date of valuations shall not fall under the scope of this report.
                  <br />
                  (L).We are neither the auditors to the owner of the property (ies) nor the firms, associate no are we the statutory auditors to the branch from which the loan is proposed to be availed / already availed.
                  <br />
                  (M).Value varies with the purpose and the date. This report is not to be referred for the purpose is different other than valuation of mortgaged property.
                </p>
              </div>

              {/* Disclaimer & Sign-off Section */}
              <div >
                <h1>Disclaimer :</h1>
                <p>
                  I/We hereby declare that:
                  <br />
                  (1) Our Engineer have personally inspected the property
                  <br />
                  (2) I/We have no direct or Indirect Interest in the property valued
                  <br />
                  (3) The information furnished above is true and correct to my/our knowledge
                  <br />
                  (4) Compensation is not contingent upon rendering a specified value
                  <br />
                  (5) Assistance was not received in the preparation of the appraisal.
                  <br />
                  (6) Our Firm have no direct or indirect interest in the property valued
                  <br />
                  (7) The information furnished in the report is true and correct to the best of our knowledge and belief and is based on the information furnished with the technical
                  <br />
                  (8) The names of customer or builder are taken as per the technical and papers received with the technical and we don't take any liability regarding the same nor title clearance of the property
                  <br />
                  (9) We are not responsible for the authentication of documents, clear title technical and other such related
                  <br />
                  (10) Validity of the value worked out regarding the concerned property is for the period of 3 months from the date of the report.
                  <br />
                  Document Enl.: - As Above.
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '30px',
                    marginTop: '30px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      gap: '15px',
                    }}
                  >
                    <label htmlFor="declarationDate" style={{ margin: 0, width: 'auto' }}>
                      Date:
                    </label>
                    <input
                      type="text"
                      name="declarationDate"
                      id="declarationDate"
                      placeholder=""
                      className={styles.input}
                      value={formData.declarationDate || formData.DeclarationDate || ''}
                      onChange={handleChange}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                      gap: '15px',
                    }}
                  >
                    <label htmlFor="declarationPlace" style={{ margin: 0, width: 'auto' }}>
                      Place:
                    </label>
                    <input
                      type="text"
                      name="declarationPlace"
                      id="declarationPlace"
                      placeholder=""
                      className={styles.input}
                      value={formData.declarationPlace || formData.DeclarationPlace || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '20px' }}>
                  <p>Name of valuer: VASTUVISHWA (Engg. Pankaj Bagul)</p>
                  <p>
                    Registration No
                    <br />
                    .NSK/CCIT/34AB/PSB/337/42/CT-I/2020-21
                  </p>
                </div>
              </div>

              {/* Final Disclaimer Section */}
              <div className={styles.formSection}>
                <h1>Disclaimer :</h1>
                <p>
                  Disclaimer : The present report is issued only on the strength of information and documents provided by the client. The authenticity of information and document provided by the client is the sole liability of client, however the present valuation report is qualified in value and submitted from the records placed before us by the client “On as is where is basis” without any liability on the part of the undersigned. Our views expressed herein are based on specific information and documents provided by the client, and there is no assurance that a regulatory authority may not adopt a variant position. Changes in facts on account of information and documents provided by the client can result in different conclusions in respect of valuation. In any event, third party shall not be entitled to rely upon the views expressed herein or the figure of valuation without our prior written consent, and any reliance upon the same shall be restricted to the situation specifically referred to above. The present report shall not construed title clearance and existence of subject property, however the present report shall not have any evidentiary value.
                </p>
              </div></>
          )}

          {/* PAGE 12: Photo Uploads */}
          {currentPage === 12 && (
            <>
              <lable>Satellite Map :</lable>

              <label htmlFor="satelliteMap">Upload photo satelite map</label><br></br>
              <input
                type="file"
                id="satelliteMap" className={styles.fileInput}
                name="satelliteMap"
                accept="image/*"
                onChange={(e) => handleImageChange("satelliteMap", e)}
              />
              {formData.satelliteMap && (
                <div className={styles.imagePreview}>
                  <img src={formData.satelliteMap} alt="Satellite Map Preview" className={styles.previewImage} />
                </div>
              )}
              <lable>PHOTOGRAPHS OF PROPERTY</lable>
              <label htmlFor="hall">Upload photo Hall</label><br></br>
              <input
                type="file"
                id="hall" className={styles.fileInput}
                name="hall"
                accept="image/*"
                onChange={(e) => handleImageChange("hall", e)}
              />
              {formData.hall && (
                <div className={styles.imagePreview}>
                  <img src={formData.hall} alt="Hall Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="kitchen">Upload photo Kichen :</label><br></br>
              <input
                type="file"
                id="kitchen" className={styles.fileInput}
                name="kitchen"
                accept="image/*"
                onChange={(e) => handleImageChange("kitchen", e)}
              />
              {formData.kitchen && (
                <div className={styles.imagePreview}>
                  <img src={formData.kitchen} alt="Kitchen Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="bedroom">Upload photo Bedroom :</label><br></br>
              <input
                type="file"
                id="bedroom" className={styles.fileInput}
                name="bedroom"
                accept="image/*"
                onChange={(e) => handleImageChange("bedroom", e)}
              />
              {formData.bedroom && (
                <div className={styles.imagePreview}>
                  <img src={formData.bedroom} alt="Bedroom Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="otherRoom">Upload photo other room :</label><br></br>
              <input
                type="file"
                id="otherRoom" className={styles.fileInput}
                name="otherRoom"
                accept="image/*"
                onChange={(e) => handleImageChange("otherRoom", e)}
              />
              {formData.otherRoom && (
                <div className={styles.imagePreview}>
                  <img src={formData.otherRoom} alt="Other Room Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="otherPhoto">Upload photo other photo :</label><br></br>
              <input
                type="file"
                id="otherPhoto" className={styles.fileInput}
                name="otherPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("otherPhoto", e)}
              />
              {formData.otherPhoto && (
                <div className={styles.imagePreview}>
                  <img src={formData.otherPhoto} alt="Other Photo Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="externalPhoto">Upload photo external photo :</label><br></br>
              <input
                type="file"
                id="externalPhoto" className={styles.fileInput}
                name="externalPhoto"
                accept="image/*"
                onChange={(e) => handleImageChange("externalPhoto", e)}
              />
              {formData.externalPhoto && (
                <div className={styles.imagePreview}>
                  <img src={formData.externalPhoto} alt="External Photo Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="frontSite">Upload photo front site :</label><br></br>
              <input
                type="file"
                id="frontSite" className={styles.fileInput}
                name="frontSite"
                accept="image/*"
                onChange={(e) => handleImageChange("frontSite", e)}
              />
              {formData.frontSite && (
                <div className={styles.imagePreview}>
                  <img src={formData.frontSite} alt="Front Site Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="roadSite">Upload photo road site :</label><br></br>
              <input
                type="file"
                id="roadSite" className={styles.fileInput}
                name="roadSite"
                accept="image/*"
                onChange={(e) => handleImageChange("roadSite", e)}
              />
              {formData.roadSite && (
                <div className={styles.imagePreview}>
                  <img src={formData.roadSite} alt="Road Site Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label><br></br>
              <input
                type="file"
                id="selfieWithProperty"
                name="selfieWithProperty"
                accept="image/*"
                className={styles.fileInput}
                onChange={(e) => handleImageChange("selfieWithProperty", e)}
              />
              {formData.selfieWithProperty && (
                <div className={styles.imagePreview}>
                  <img src={formData.selfieWithProperty} alt="Selfie with Property Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>

              <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label><br></br>
              <input
                type="file"
                id="selfieWithPerson" className={styles.fileInput}
                name="selfieWithPerson"
                accept="image/*"
                onChange={(e) => handleImageChange("selfieWithPerson", e)}
              />
              {formData.selfieWithPerson && (
                <div className={styles.imagePreview}>
                  <img src={formData.selfieWithPerson} alt="Selfie with Person Preview" className={styles.previewImage} style={{ width: '300px', height: '300px', maxHeight: 'none', objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                </div>
              )}
              <br></br>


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

        {
          saveMessage && (
            <div className={styles.saveMessage}>
              {saveMessage}
            </div>
          )
        }

      </form >
    </div >
  )
}

       
